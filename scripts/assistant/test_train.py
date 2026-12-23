"""Контроль возобновления и экспорта с подставным тренером."""

import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from dataset import build_batch
from runtime import ByteLock
from test_dataset import feedback
from train import atomic_json, plan_training, run_training, sha_file


class Trainer:
    def __init__(self, calls, phase, fail_at=None, zero=False):
        self.calls, self.phase, self.fail_at, self.zero = calls, phase, fail_at, zero

    def step(self, index):
        self.calls.append((self.phase, index))
        if self.fail_at == index:
            raise RuntimeError("fixture interrupted")
        return {"step": index, "loss": 1.25, "gradient": 0 if self.zero else .25}

    def checkpoint(self, path, stamp, history):
        atomic_json(path, {"stamp": stamp, "history": history, "optimizer": "fixture"})

    def restore(self, path, stamp):
        value = json.loads(path.read_text(encoding="utf-8"))
        if value["stamp"] != stamp:
            raise ValueError("Контрольная точка относится к другому профилю.")
        return value["history"]

    def export(self, staging):
        (staging / "adapter.gguf").write_bytes(b"fixture")
        return 48

    def close(self):
        pass


class TrainTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.lock = self.root / "gpu.lock"
        self.batch = self.root / "batches" / build_batch(feedback(), 499, self.root / "batches")["batchId"]
        self.calls = []
        self.versions = {"torch": "fixture"}
        self.profile = {
            "version": 1, "allowedUse": "fixture", "inferenceBaseSha256": "b" * 64,
            "base": self.tree("base", ["config.json", "tokenizer.json", "tokenizer_config.json", "model.safetensors"]),
            "initial": self.tree("initial", ["adapter_config.json", "adapter_model.safetensors"]),
            "converter": self.tree("converter", ["convert_lora_to_gguf.py"]),
        }
        streamer = self.root / "streaming.py"
        streamer.write_text("fixture", encoding="utf-8")
        self.profile["streamer"] = {"path": str(streamer), "sha256": sha_file(streamer)}

    def tree(self, name, entries):
        root = self.root / name
        root.mkdir()
        hashes = {}
        for entry in entries:
            path = root / entry
            path.write_bytes(b"fixture")
            hashes[entry] = sha_file(path)
        return {"path": str(root), "files": hashes}

    def train(self, factory, versions=None):
        return run_training(self.batch, self.profile, self.root, self.lock, factory, versions or self.versions)

    def test_resume_optimizer_and_completed_candidate(self):
        def factory(_, messages, seed):
            self.assertEqual(len(messages), 96)
            self.assertIn("compareLock", messages[0][0][0]["content"])
            self.assertEqual(seed, 499)
            phase = "epoch" if self.calls else "probe"
            return Trainer(self.calls, phase, fail_at=3 if phase == "epoch" else None)

        with self.assertRaisesRegex(RuntimeError, "interrupted"):
            self.train(factory)
        self.assertEqual(self.calls, [("probe", n) for n in range(1, 5)] + [("epoch", n) for n in range(1, 4)])
        with self.assertRaisesRegex(ValueError, "другому запуску"):
            self.train(lambda *_: Trainer(self.calls, "unexpected"), {"torch": "changed"})
        result = self.train(lambda *_: Trainer(self.calls, "resume"))
        self.assertEqual([step for phase, step in self.calls if phase == "resume"], list(range(3, 25)))
        self.assertEqual(result["steps"], 24)
        self.assertEqual(result["matrices"], 48)
        self.assertEqual(result, self.train(lambda *_: self.fail("Завершённый кандидат повторно обучается.")))

    def test_zero_gradient_busy_missing_and_modified_weights(self):
        holder = ByteLock(self.lock)
        self.assertTrue(holder.acquire())
        try:
            with self.assertRaisesRegex(RuntimeError, "GPU занят"):
                self.train(lambda *_: self.fail("Запуск при занятой блокировке."))
        finally:
            holder.close()
        with self.assertRaisesRegex(ValueError, "градиента"):
            self.train(lambda *_: Trainer(self.calls, "probe", zero=True))
        self.assertFalse((self.root / "candidates" / self.batch.name).exists())
        changed = Path(self.profile["base"]["path"]) / "model.safetensors"
        changed.write_bytes(b"changed")
        with self.assertRaisesRegex(ValueError, "хеш"):
            self.train(lambda *_: self.fail("Запуск с изменёнными весами."))
        changed.unlink()
        with self.assertRaisesRegex(ValueError, "отсутствует"):
            self.train(lambda *_: self.fail("Запуск с отсутствующими весами."))

    def test_plan_never_locks_or_creates_candidate(self):
        (self.root / "training-profile.json").write_text(json.dumps(self.profile), encoding="utf-8")
        with patch("train.ByteLock", side_effect=AssertionError("План обращается к GPU")), \
                patch("train.package_versions", return_value=self.versions):
            self.assertEqual(plan_training(self.root), {
                "batchId": self.batch.name, "blockers": [], "steps": 24, "probeSteps": 4, "gpuOpened": False,
            })
        self.assertFalse((self.root / "candidates").exists())
