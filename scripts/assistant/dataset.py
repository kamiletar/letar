"""Генерация независимых синтетических партий для диагностики compareLock."""

from collections import Counter
import argparse
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import random
import re
import subprocess
import tempfile


ROOT = Path(__file__).resolve().parents[2]
ARTIFACTS = ROOT / ".claude" / "artifacts" / "letar-assistant"
GROUPS = ("single", "multiple", "dependency", "malformed")
KINDS_BY_ERROR = {"wrong_key": "single", "ambiguous": "multiple", "invalid_schema": "malformed"}
HASH = re.compile(r"^[a-f0-9]{64}$")
BATCH = re.compile(r"^lock-v1-[a-f0-9]{20}$")
PROMPT = "Проверь отчёт compareLock. Верни JSON результата diff, ok, clarify или review."
VERIFY = """
import { createPilotSuite } from './scripts/assistant/pilot-cases.mjs'
import { diagnoseLock } from './libs/assistant-mcp/src/logs.ts'
const suite = createPilotSuite()
const excluded = new Set(suite.input.cases.map(({ id }) => id))
for (const path of Object.keys(suite.input.fixtures.fixed)) {
  if (/^(apps|libs)\\//.test(path)) excluded.add(path.split('/')[1])
}
const input = await new Response(Bun.stdin.stream()).json()
console.log(JSON.stringify({ pilotHash: suite.sha256, excluded: [...excluded].sort(), outputs: input.map(lines => diagnoseLock(lines)) }))
"""


def digest(content):
    return hashlib.sha256(content).hexdigest()


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode()


def file_bytes(directory, name, maximum=2 * 1024 * 1024):
    file = Path(directory) / name
    if file.is_symlink() or file.resolve() != file.absolute() or not file.is_file():
        raise ValueError("Недопустимый файл партии.")
    with file.open("rb") as stream:
        data = stream.read(maximum + 1)
    if len(data) > maximum:
        raise ValueError("Файл партии превышает лимит.")
    return data


def oracle(lines):
    call = subprocess.run(["bun", "-e", VERIFY], input=json_bytes(lines), capture_output=True, cwd=ROOT,
                          shell=False, timeout=15, check=True)
    return json.loads(call.stdout)


def allocations(summary):
    if not isinstance(summary, dict) or set(summary) != {"enabled", "version", "totals", "outcomes", "failures"} \
            or summary["enabled"] is not True or summary["version"] != 1 or not isinstance(summary["failures"], list):
        raise ValueError("Недопустимый источник сводки.")
    weights = Counter({group: 1 for group in GROUPS})
    unsupported = Counter()
    count = 0
    for outcome in summary["failures"]:
        if not isinstance(outcome, dict) or set(outcome) != {"tool", "code", "profileHash", "count"}:
            raise ValueError("Недопустимая строка сводки.")
        tool, code, profile, number = (outcome[key] for key in ("tool", "code", "profileHash", "count"))
        if (tool not in {"analyze_logs", "assistant_status", "find_context", "lookup_task", "suggest_tests",
                         "review_diff", "summarize_doc", "suggest_skill", "recall_decisions", "prepare_task"}
                or code not in {"invalid_schema", "wrong_key", "bad_reference", "ambiguous"}
                or (profile is not None and (not isinstance(profile, str) or not HASH.fullmatch(profile)))
                or type(number) is not int or not 0 < number <= 10**9):
            raise ValueError("Недопустимый агрегат.")
        if tool != "analyze_logs" or code not in KINDS_BY_ERROR:
            unsupported[f"{tool}/{code}"] += number
            continue
        count += number
        weights[KINDS_BY_ERROR[code]] += number
    if count == 0:
        return None, dict(unsupported)
    exact = {group: Fraction(48 * weights[group], sum(weights.values())) for group in GROUPS}
    allocated = {group: 12 + int(exact[group]) for group in GROUPS}
    remaining = 96 - sum(allocated.values())
    for group in sorted(GROUPS, key=lambda key: (int(exact[key]) - exact[key], key))[:remaining]:
        allocated[group] += 1
    return allocated, dict(unsupported)


def generate(seed, counts, *, train_only=False):
    rng = random.Random(seed)
    splits = {}
    unique = 0
    layout = (("train", counts),) if train_only else (("train", counts), ("holdout", dict.fromkeys(GROUPS, 8)))
    for split, groups in layout:
        kinds = [kind for kind in GROUPS for _ in range(groups[kind])]
        rng.shuffle(kinds)
        rows = []
        for kind in kinds:
            family = f"assist-lock-{seed:08x}-{unique:03d}"
            unique += 1
            paths = [f"libs/{family}-main", f"apps/{family}-aux"]
            package, lock = {}, {}
            for path in paths:
                left, right = rng.sample(range(1, 25), 2)
                package[path] = f"{rng.randrange(1, 8)}.{left}.0"
                lock[path] = package[path].split('.')[0] + f".{right}.0"
            differing = paths if kind == "multiple" else paths[:1]
            if kind == "single":
                path = differing[0]
                expected = {"result": "diff", "path": path, "packageVersion": package[path], "lockVersion": lock[path]}
            else:
                expected = {"result": {"multiple": "clarify", "dependency": "ok", "malformed": "review"}[kind]}
            lines = [f"{path}: version package.json={package[path]} lock={lock[path]}" for path in differing]
            if kind == "dependency":
                lines = [f"{paths[0]}: dependencies — synthetic-dep: package.json=1.2.0 lock=1.0.0"]
            if kind == "malformed":
                lines = [lines[0].replace(" lock=", " unknown=")]
            rows.append({"id": f"{split}-{unique:03d}", "family": family, "kind": kind,
                         "input": {"instruction": PROMPT, "diagnostics": lines}, "answer": expected})
        splits[split] = rows
    return splits


def audit_splits(splits, excluded):
    families, identifiers, inputs = set(), set(), set()
    for split, size in (("train", 96), ("holdout", 32)):
        rows = splits[split]
        if len(rows) != size or {row["kind"] for row in rows} != set(GROUPS):
            raise ValueError("Неполное покрытие партии.")
        for row in rows:
            family, identifier = row["family"], row["id"]
            fingerprint = digest(json_bytes(row["input"]))
            if family in families or identifier in identifiers or fingerprint in inputs:
                raise ValueError("Повтор или пересечение выборок.")
            workspaces = {match for line in row["input"]["diagnostics"]
                          for match in re.findall(r"(?:apps|libs)/([a-z0-9-]+)", line)}
            if family in excluded or identifier in excluded or workspaces & excluded:
                raise ValueError("Пересечение с семейством пилота.")
            if set(row["input"]) != {"instruction", "diagnostics"} or row["input"]["instruction"] != PROMPT:
                raise ValueError("Недопустимый формат входа.")
            families.add(family)
            identifiers.add(identifier)
            inputs.add(fingerprint)


def build_batch(summary, seed, output, verify=oracle):
    if type(seed) is not int or not 0 <= seed < 2**32:
        raise ValueError("Нужен закреплённый seed.")
    counts, unsupported = allocations(summary)
    if counts is None:
        return {"ready": False, "reason": "empty-diagnostic-feedback", "unsupported": unsupported}
    splits = generate(seed, counts)
    all_rows = splits["train"] + splits["holdout"]
    checked = verify([row["input"]["diagnostics"] for row in all_rows])
    pilot_hash, excluded = checked["pilotHash"], checked["excluded"]
    audit_splits(splits, set(excluded))
    if not HASH.fullmatch(pilot_hash) or checked["outputs"] != [row["answer"] for row in all_rows]:
        return {"ready": False, "reason": "oracle-mismatch", "unsupported": unsupported}
    files = {split + ".jsonl": b"".join(map(json_bytes, rows)) for split, rows in splits.items()}
    hashes = {name: digest(data) for name, data in files.items()}
    generator_sha = digest(Path(__file__).read_bytes())
    validator_sha = digest((ROOT / "libs" / "assistant-mcp" / "src" / "logs.ts").read_bytes())
    identifier = "lock-v1-" + digest(json_bytes([seed, hashes, generator_sha, validator_sha, pilot_hash]))[:20]
    manifest = {
        "version": 1, "ready": True, "batchId": identifier, "seed": seed, "files": hashes,
        "source": "synthetic-compareLock", "basis": "programmatic-synthetic", "pilotHash": pilot_hash,
        "excluded": excluded, "generatorSha256": generator_sha, "oracleSha256": validator_sha, "unsupported": unsupported,
        "groups": {split: dict(Counter(row["kind"] for row in rows)) for split, rows in splits.items()},
    }
    output = Path(output).absolute()
    output.mkdir(parents=True, exist_ok=True)
    if output.resolve() != output or output.is_symlink():
        raise ValueError("Недопустимый каталог партии.")
    destination = output / identifier
    if destination.exists():
        validate_batch(destination)
        return json.loads(file_bytes(destination, "manifest.json"))
    with tempfile.TemporaryDirectory(dir=output, prefix=".batch-") as temporary:
        path = Path(temporary)
        for name, data in files.items():
            (path / name).write_bytes(data)
        (path / "manifest.json").write_bytes(json_bytes(manifest))
        try:
            path.rename(destination)
        except OSError:
            if not destination.exists():
                raise
            validate_batch(destination)
    return manifest


def validate_batch(directory, split=None):
    directory = Path(directory).absolute()
    manifest = json.loads(file_bytes(directory, "manifest.json"))
    if (manifest.get("version") != 1 or manifest.get("ready") is not True or manifest.get("batchId") != directory.name
            or not BATCH.fullmatch(directory.name) or manifest.get("source") != "synthetic-compareLock"
            or manifest.get("basis") != "programmatic-synthetic"
            or manifest.get("generatorSha256") != digest(Path(__file__).read_bytes())
            or manifest.get("oracleSha256") != digest((ROOT / "libs" / "assistant-mcp" / "src" / "logs.ts").read_bytes())
            or set(manifest.get("files", {})) != {"train.jsonl", "holdout.jsonl"}):
        raise ValueError("Недопустимый манифест партии.")
    required_id = "lock-v1-" + digest(json_bytes([
        manifest["seed"], manifest["files"], manifest["generatorSha256"], manifest["oracleSha256"], manifest["pilotHash"],
    ]))[:20]
    if required_id != directory.name:
        raise ValueError("Манифест партии изменён.")
    counts = manifest.get("groups", {}).get("train")
    if (not isinstance(counts, dict) or set(counts) != set(GROUPS)
            or any(type(count) is not int or count < 12 for count in counts.values())
            or sum(counts.values()) != 96 or manifest["groups"].get("holdout") != dict.fromkeys(GROUPS, 8)
            or type(manifest["seed"]) is not int or not 0 <= manifest["seed"] < 2**32):
        raise ValueError("Манифест покрытия изменён.")
    expected = generate(manifest["seed"], counts, train_only=split == "train")
    # Раннер получает только собственную выборку. Полный аудит — при создании или проверке партии.
    splits = {}
    for name in (("train", "holdout") if split is None else (split,)):
        filename = name + ".jsonl"
        encoded = file_bytes(directory, filename)
        if digest(encoded) != manifest["files"][filename]:
            raise ValueError("Контрольная сумма партии изменилась.")
        splits[name] = [json.loads(line) for line in encoded.splitlines()]
        if splits[name] != expected[name]:
            raise ValueError("Строки партии расходятся с закреплённым генератором.")
    if split is None:
        audit_splits(splits, set(manifest["excluded"]))
    return manifest, splits


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, required=True)
    args = parser.parse_args()
    summary = json.loads(file_bytes(ARTIFACTS / "feedback", "summary.json"))
    result = build_batch(summary, args.seed, ARTIFACTS / "batches")
    print(json_bytes(result).decode(), end="")
    return 0 if result["ready"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
