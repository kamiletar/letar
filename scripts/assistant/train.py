"""Подготовка и явный запуск одной локальной эпохи для analyze_logs."""

import argparse
import importlib.metadata
import importlib.util
import json
import math
import os
from pathlib import Path
import random
import re
import subprocess
import sys
import tempfile

from dataset import ARTIFACTS, BATCH, HASH, ROOT, digest, file_bytes, json_bytes, validate_batch
from runtime import ByteLock


ACCUMULATION = 4
PROBE_STEPS = 4
LEARNING_RATE = 6e-5
GPU_LOCK = ARTIFACTS.parent / "qwen-lab" / "runs" / ".gpu.lock"
PACKAGES = ("torch", "transformers", "peft", "bitsandbytes", "psutil", "safetensors")
RENDER = r"""
import { checkedMessages } from './libs/assistant-mcp/src/inference.ts'
import { logModelInstruction, logModelQuery } from './libs/assistant-mcp/src/logs.ts'
const inputs = await new Response(Bun.stdin.stream()).json()
console.log(JSON.stringify(inputs.map(lines => checkedMessages(logModelInstruction, logModelQuery(lines.join('\n'))))))
"""


def sha_file(path):
    import hashlib

    with Path(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def atomic_json(path, value):
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".assistant-", delete=False) as stream:
        temporary = Path(stream.name)
        try:
            stream.write(json_bytes(value))
            stream.flush()
            os.fsync(stream.fileno())
        except BaseException:
            stream.close()
            temporary.unlink(missing_ok=True)
            raise
    try:
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def local_path(path, *, directory=False):
    value = Path(path)
    exists = value.is_dir() if directory else value.is_file()
    if not value.is_absolute() or not exists or value.is_symlink() or value.resolve() != value:
        raise ValueError("Локальный ресурс отсутствует или подменён.")
    return value


def checked_tree(entry, *, verify):
    if not isinstance(entry, dict) or set(entry) != {"path", "files"}:
        raise ValueError("Нужен закреплённый каталог ресурсов.")
    root = local_path(entry["path"], directory=True)
    files = entry["files"]
    if not isinstance(files, dict) or not 0 < len(files) <= 512:
        raise ValueError("Нет списка закреплённых файлов.")
    seen = set()
    for directory, directories, names in os.walk(root, followlinks=False):
        for name in directories:
            local_path(Path(directory) / name, directory=True)
        for name in names:
            if name.endswith(".pyc") and "__pycache__" in Path(directory).parts:
                continue
            path = local_path(Path(directory) / name)
            relative = path.relative_to(root).as_posix()
            expected = files.get(relative)
            if not isinstance(expected, str) or not HASH.fullmatch(expected) or verify and sha_file(path) != expected:
                raise ValueError("Состав или хеш закреплённого каталога изменился.")
            seen.add(relative)
    if seen != set(files):
        raise ValueError("Закреплённый ресурс отсутствует.")
    return root


def resolve_profile(profile, *, verify):
    required = {"version", "allowedUse", "base", "initial", "converter", "streamer", "inferenceBaseSha256"}
    if (not isinstance(profile, dict) or set(profile) != required or profile["version"] != 1
            or not isinstance(profile["allowedUse"], str) or not profile["allowedUse"].strip()
            or not isinstance(profile["inferenceBaseSha256"], str) or not HASH.fullmatch(profile["inferenceBaseSha256"])):
        raise ValueError("Требуется локальный профиль с основанием использования.")
    base = checked_tree(profile["base"], verify=verify)
    initial = checked_tree(profile["initial"], verify=verify)
    converter = checked_tree(profile["converter"], verify=verify)
    if not {"config.json", "tokenizer.json", "tokenizer_config.json"} <= set(profile["base"]["files"]):
        raise ValueError("Не найдена локальная база с токенизатором.")
    if not any(name.endswith(".safetensors") for name in profile["base"]["files"]):
        raise ValueError("Не найдены локальные веса.")
    if not {"adapter_model.safetensors", "adapter_config.json"} <= set(profile["initial"]["files"]):
        raise ValueError("Не найден исходный адаптер.")
    if "convert_lora_to_gguf.py" not in profile["converter"]["files"]:
        raise ValueError("Не найден локальный конвертер.")
    source = profile["streamer"]
    if not isinstance(source, dict) or set(source) != {"path", "sha256"}:
        raise ValueError("Не задан проверенный локальный загрузчик.")
    streamer = local_path(source["path"])
    if not HASH.fullmatch(source["sha256"]) or verify and sha_file(streamer) != source["sha256"]:
        raise ValueError("Хеш локального загрузчика изменился.")
    return {"base": base, "initial": initial, "converter": converter, "streamer": streamer}


def package_versions():
    return {name: importlib.metadata.version(name) for name in PACKAGES}


def render_inputs(rows):
    result = subprocess.run(["bun", "-e", RENDER], input=json_bytes([row["input"]["diagnostics"] for row in rows]),
                            capture_output=True, cwd=ROOT, shell=False, timeout=15, check=True, env=offline_env())
    messages = json.loads(result.stdout)
    if len(messages) != len(rows):
        raise ValueError("Не воспроизведён формат запросов.")
    return messages


def render_examples(rows):
    messages = render_inputs(rows)
    return [(messages[index], json_bytes({"status": "ok", "data": row["answer"], "citations": []}).decode().strip())
            for index, row in enumerate(rows)]


def offline_env():
    return {**os.environ, "HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1", "HF_DATASETS_OFFLINE": "1"}


def checked_step(record, step):
    if (not isinstance(record, dict) or set(record) != {"step", "loss", "gradient"} or record["step"] != step
            or any(type(record[key]) not in (int, float) or not math.isfinite(record[key]) for key in ("loss", "gradient"))
            or record["loss"] < 0 or record["gradient"] <= 0):
        raise ValueError("Проба или шаг не прошли проверку функции потерь и градиента.")
    return record


def verify_candidate(directory):
    meta = json.loads(file_bytes(directory, "candidate.json"))
    path = local_path(Path(directory) / "adapter.gguf")
    if (meta.get("version") != 1 or meta.get("operation") != "analyze_logs" or meta.get("batchId") != directory.name
            or meta.get("matrices") != 48 or meta.get("steps") != 24 or sha_file(path) != meta.get("sha256")):
        raise ValueError("Кандидат повреждён или записан для другой операции.")
    return meta


def run_training(batch, profile, artifacts, lock_path, trainer_factory, versions):
    manifest, partitions = validate_batch(batch, "train")
    batch_id = manifest["batchId"]
    stamp = {
        "batchId": batch_id, "trainSha256": manifest["files"]["train.jsonl"],
        "profileSha256": digest(json_bytes(profile)), "runnerSha256": sha_file(__file__),
        "contractSha256": sha_file(ROOT / "libs" / "assistant-mcp" / "src" / "inference.ts"),
        "seed": manifest["seed"], "packages": versions, "accumulation": ACCUMULATION, "lr": LEARNING_RATE,
    }
    lock = ByteLock(lock_path)
    if not lock.acquire():
        raise RuntimeError("GPU занят.")
    try:
        assets = resolve_profile(profile, verify=True)
        work = artifacts / "training" / batch_id
        destination = artifacts / "candidates" / batch_id
        if destination.exists():
            candidate = verify_candidate(destination)
            if candidate["stamp"] != stamp:
                raise ValueError("Готовый кандидат относится к другому профилю.")
            return candidate
        work.mkdir(parents=True, exist_ok=True)
        destination.parent.mkdir(parents=True, exist_ok=True)
        local_path(work, directory=True)
        local_path(destination.parent, directory=True)
        examples = render_examples(partitions["train"])
        random.Random(manifest["seed"]).shuffle(examples)
        probe = work / "probe.json"
        if probe.exists():
            previous = json.loads(file_bytes(work, probe.name))
            if previous.get("stamp") != stamp or len(previous.get("history", [])) != PROBE_STEPS:
                raise ValueError("Проба относится к другому запуску.")
            for index, sample in enumerate(previous["history"], 1):
                checked_step(sample, index)
        else:
            trainer = trainer_factory(assets, examples, manifest["seed"])
            try:
                history = [checked_step(trainer.step(step), step) for step in range(1, PROBE_STEPS + 1)]
            finally:
                trainer.close()
            atomic_json(probe, {"stamp": stamp, "history": history})
        trainer = trainer_factory(assets, examples, manifest["seed"])
        try:
            checkpoint = work / "checkpoint.pt"
            if checkpoint.exists():
                local_path(checkpoint)
            history = trainer.restore(checkpoint, stamp) if checkpoint.exists() else []
            total = len(examples) // ACCUMULATION
            if len(history) > total:
                raise ValueError("Контрольная точка выходит за одну эпоху.")
            for index, sample in enumerate(history, 1):
                checked_step(sample, index)
            for index in range(len(history) + 1, total + 1):
                history.append(checked_step(trainer.step(index), index))
                trainer.checkpoint(checkpoint, stamp, history)
            with tempfile.TemporaryDirectory(dir=destination.parent, prefix=".candidate-") as temporary:
                staging = Path(temporary)
                matrices = trainer.export(staging)
                path = local_path(staging / "adapter.gguf")
                if matrices != 48 or path.stat().st_size == 0:
                    raise ValueError("Проверка матриц адаптера не прошла.")
                candidate = {"version": 1, "batchId": batch_id, "operation": "analyze_logs", "stamp": stamp,
                             "baseSha256": profile["inferenceBaseSha256"], "sha256": sha_file(path),
                             "matrices": matrices, "steps": total}
                atomic_json(staging / "candidate.json", candidate)
                staging.rename(destination)
            return candidate
        finally:
            trainer.close()
    finally:
        lock.close()


def plan_training(artifacts):
    blockers = []
    try:
        profile = json.loads(file_bytes(artifacts, "training-profile.json"))
        resolve_profile(profile, verify=False)
    except (OSError, ValueError, TypeError, KeyError):
        blockers.append("local-training-profile-or-weights")
    try:
        package_versions()
    except importlib.metadata.PackageNotFoundError:
        blockers.append("local-training-environment")
    selected = None
    for batch in sorted((artifacts / "batches").glob("lock-v1-*")):
        if not BATCH.fullmatch(batch.name):
            continue
        try:
            validate_batch(batch, "train")
            if (artifacts / "candidates" / batch.name).exists():
                verify_candidate(artifacts / "candidates" / batch.name)
                continue
        except (OSError, ValueError, TypeError, KeyError):
            continue
        selected = batch.name
        break
    if selected is None:
        blockers.append("no-ready-batch")
    return {"batchId": selected, "blockers": blockers, "steps": 24, "probeSteps": PROBE_STEPS, "gpuOpened": False}


class TorchTrainer:
    """Локальный NF4-профиль диагностики с продолжением от проверенного адаптера."""

    def __init__(self, assets, samples, seed):
        os.environ.update({key: value for key, value in offline_env().items() if key.endswith("_OFFLINE")})
        import psutil
        import torch
        from peft import PeftModel
        from transformers import AutoTokenizer, BitsAndBytesConfig, Qwen3_5ForCausalLM
        import transformers.modeling_utils as modeling

        if not torch.cuda.is_available() or torch.cuda.mem_get_info()[0] < 11 * 2**30 \
                or psutil.virtual_memory().available < 5 * 2**30:
            raise RuntimeError("Недостаточно свободной VRAM или RAM.")
        torch.manual_seed(seed)
        torch.set_num_threads(2)
        quant = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_use_double_quant=True,
                                   bnb_4bit_compute_dtype=torch.bfloat16)
        spec = importlib.util.spec_from_file_location("letar_verified_streamer", assets["streamer"])
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        original = modeling.safe_open
        modeling.safe_open = module.Reader
        try:
            base, info = Qwen3_5ForCausalLM.from_pretrained(
                str(assets["base"]), local_files_only=True, device_map={"": 0}, dtype=torch.bfloat16,
                attn_implementation="sdpa", quantization_config=quant, output_loading_info=True,
            )
        finally:
            modeling.safe_open = original
        if any(info.get(key) for key in ("missing_keys", "mismatched_keys", "error_msgs")):
            raise RuntimeError("Локальная база загружена с ошибками.")
        model = PeftModel.from_pretrained(base, str(assets["initial"]), is_trainable=True, local_files_only=True)
        model.gradient_checkpointing_enable(gradient_checkpointing_kwargs={"use_reentrant": False})
        model.enable_input_require_grads()
        model.train()
        tokenizer = AutoTokenizer.from_pretrained(str(assets["base"]), local_files_only=True)
        eos = tokenizer.convert_tokens_to_ids("<|im_end|>")
        self.samples = []
        for messages, answer in samples:
            encoded = tokenizer.apply_chat_template(messages, add_generation_prompt=True, enable_thinking=False, tokenize=False)
            prompt = tokenizer.encode(encoded, add_special_tokens=False)
            target = tokenizer.encode(answer, add_special_tokens=False) + [eos]
            if not prompt or len(prompt) + len(target) > 2048:
                raise ValueError("Синтетический пример превышает профиль контекста.")
            self.samples.append((prompt, target))
        self.assets, self.torch, self.psutil, self.model = assets, torch, psutil, model
        self.parameters = {name: param for name, param in model.named_parameters() if param.requires_grad}
        if len(self.parameters) != 48 or any(not param.is_cuda for param in model.parameters()):
            raise ValueError("Не совпадает состав адаптера или часть весов осталась вне GPU.")
        self.optimizer = torch.optim.AdamW(list(self.parameters.values()), lr=LEARNING_RATE, foreach=False)
        self.optimizer.zero_grad(set_to_none=True)

    def step(self, index):
        torch = self.torch
        if self.psutil.virtual_memory().available < 1200 * 2**20:
            raise RuntimeError("Свободная RAM ниже 1200 МиБ. Последний законченный шаг сохранён.")
        begin = (index - 1) * ACCUMULATION
        values = []
        for prompt, answer in self.samples[begin:begin + ACCUMULATION]:
            tensor = torch.tensor([prompt + answer], device="cuda")
            with torch.autocast("cuda", dtype=torch.bfloat16):
                logits = self.model(input_ids=tensor[:, :-1], use_cache=False, logits_to_keep=len(answer)).logits
                loss = torch.nn.functional.cross_entropy(logits[0].float(), tensor[0, -len(answer):])
            value = loss.item()
            if not math.isfinite(value):
                raise RuntimeError("Функция потерь не конечна.")
            (loss / ACCUMULATION).backward()
            values.append(value)
        gradient = torch.nn.utils.clip_grad_norm_(list(self.parameters.values()), 1.0, error_if_nonfinite=True).item()
        record = checked_step({"step": index, "loss": sum(values) / ACCUMULATION, "gradient": gradient}, index)
        self.optimizer.step()
        self.optimizer.zero_grad(set_to_none=True)
        return record

    def checkpoint(self, path, stamp, history):
        with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".checkpoint-", delete=False) as file:
            staging = Path(file.name)
        try:
            self.torch.save({
                "stamp": stamp, "history": history, "optimizer": self.optimizer.state_dict(),
                "weights": {name: value.detach().cpu() for name, value in self.parameters.items()},
                "cpuRng": self.torch.get_rng_state(), "cudaRng": self.torch.cuda.get_rng_state(),
            }, staging)
            staging.replace(path)
        finally:
            staging.unlink(missing_ok=True)

    def restore(self, path, stamp):
        torch = self.torch
        saved = torch.load(path, map_location="cpu", weights_only=True)
        if saved["stamp"] != stamp or saved["weights"].keys() != self.parameters.keys():
            raise ValueError("Контрольная точка относится к другой партии или профилю.")
        with torch.no_grad():
            for name, parameter in self.parameters.items():
                weight = saved["weights"][name]
                if weight.shape != parameter.shape or not torch.isfinite(weight).all():
                    raise ValueError("Контрольная точка содержит повреждённую матрицу.")
                parameter.copy_(weight)
        self.optimizer.load_state_dict(saved["optimizer"])
        torch.set_rng_state(saved["cpuRng"])
        torch.cuda.set_rng_state(saved["cudaRng"])
        return saved["history"]

    def export(self, staging):
        import numpy as np
        from safetensors.numpy import load_file

        peft = staging / "peft"
        target = staging / "adapter.gguf"
        converter = self.assets["converter"]
        self.model.save_pretrained(peft, safe_serialization=True, save_embedding_layers=False)
        subprocess.run([sys.executable, str(converter / "convert_lora_to_gguf.py"), "--base", str(self.assets["base"]),
                        "--outfile", str(target), "--outtype", "f32", str(peft)],
                       cwd=converter, shell=False, check=True, timeout=600,
                       env={**offline_env(), "CUDA_VISIBLE_DEVICES": "-1"})
        sys.path.insert(0, str(converter / "gguf-py"))
        try:
            import gguf

            model = gguf.GGUFReader(str(target))
            if model.fields["general.architecture"].contents() != "qwen35" \
                    or model.fields["adapter.lora.alpha"].contents() != 16:
                raise ValueError("Не совпадает профиль экспорта GGUF.")
            exported = {tensor.name: tensor.data for tensor in model.tensors}
            original = load_file(str(peft / "adapter_model.safetensors"))
            if len(original) != len(exported) or len(original) != 48:
                raise ValueError("Неполный экспорт матриц.")
            names = {"q_proj": "attn_q", "v_proj": "attn_v", "o_proj": "attn_output"}
            for name, matrix in original.items():
                match = re.search(r"\.layers\.(\d+)\.self_attn\.(q_proj|v_proj|o_proj)\.(lora_A|lora_B)\.weight$", name)
                if not match or not np.isfinite(matrix).all() or not np.any(matrix):
                    raise ValueError("Не прошла проверка формы или значений матрицы.")
                index, projection, part = match.groups()
                np.testing.assert_array_equal(matrix, exported.pop(f"blk.{index}.{names[projection]}.weight.{part.lower()}"))
            return len(original)
        finally:
            sys.path.remove(str(converter / "gguf-py"))

    def close(self):
        self.optimizer = None
        self.parameters = {}
        self.model = None
        self.torch.cuda.empty_cache()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--plan", action="store_true")
    action.add_argument("--run", metavar="BATCH")
    choice = parser.parse_args()
    if not choice.run:
        print(json_bytes(plan_training(ARTIFACTS)).decode(), end="")
        return 0
    if not BATCH.fullmatch(choice.run):
        parser.error("Недопустимый ID проверенной партии.")
    profile = json.loads(file_bytes(ARTIFACTS, "training-profile.json"))
    row = run_training(ARTIFACTS / "batches" / choice.run, profile, ARTIFACTS, GPU_LOCK,
                       TorchTrainer, package_versions())
    print(json_bytes(row).decode(), end="")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
