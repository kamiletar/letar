"""Парные проверки и переключение на временном профиле с подставным провайдером."""

import json
from pathlib import Path
import tempfile
import unittest

from dataset import build_batch, digest, validate_batch
from evaluate import activate, evaluate_candidate, read_report, rollback, selected_adapter, strict_result, verdict
from runtime import ByteLock, PROFILE
from test_dataset import feedback
from train import atomic_json, sha_file


class PromotionTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name).resolve()
        self.lock = self.root / "gpu.lock"
        self.profile = self.root / "profiles.json"
        self.original = b'{ "q35-base": {"weights":{"sha256":"' + b"a" * 64 + b'"}, "context": 8192}, "fixture":"keep" }\n'
        self.profile.write_bytes(self.original)
        self.batch = build_batch(feedback(), 500, self.root / "batches")
        batch_id = self.batch["batchId"]
        self.candidate = self.root / "candidates" / batch_id
        self.candidate.mkdir(parents=True)
        adapter = self.candidate / "adapter.gguf"
        adapter.write_bytes(b"fixture candidate")
        atomic_json(self.candidate / "candidate.json", {
            "version": 1, "operation": "analyze_logs", "batchId": batch_id, "matrices": 48, "steps": 24,
            "sha256": sha_file(adapter), "baseSha256": "a" * 64, "stamp": {"trainSha256": self.batch["files"]["train.jsonl"]},
        })
        _, data = validate_batch(self.root / "batches" / batch_id, "holdout")
        self.keys = data["holdout"]

    def pair(self, fail_control=False):
        keys = [row["answer"] for row in self.keys] + [
            {"result": "diff", "path": "libs/control-replaced", "packageVersion": "8.3.0", "lockVersion": "8.2.0"},
            {"result": "clarify"},
            {"result": "diff", "path": "libs/control-replaced", "packageVersion": "7.3.0", "lockVersion": "7.2.0"},
        ]
        assertions = self

        class Provider:
            def __init__(self, trained):
                self.trained = trained
                self.calls = 0

            def infer(self, payload):
                assertions.assertEqual(payload["operation"], "analyze_logs")
                assertions.assertEqual(len(payload["messages"]), 2)
                index = self.calls
                self.calls += 1
                answer = keys[index]
                if not self.trained and index < 2:
                    answer = {"result": "missing"}
                if self.trained and fail_control and index == len(keys) - 2:
                    answer = {"result": "ok"}
                return {"status": "ok", "text": json.dumps({
                    "status": "ok", "data": answer, "citations": [],
                })}

            def close(self):
                assertions.assertEqual(self.calls, 35)

        def factory(profile, lease, _):
            assertions.assertIsNotNone(lease.file)
            return Provider(selected_adapter(profile) is not None)

        return evaluate_candidate(self.root, self.batch["batchId"], self.lock, factory)

    def test_accept_activation_concurrent_write_and_exact_rollback(self):
        result = self.pair()
        self.assertTrue(result["passed"])
        self.assertEqual((result["baseline"], result["candidate"]), (30, 32))
        report = read_report(self.root, result["reportId"])
        self.assertEqual(report["calls"], {"baseline": 35, "candidate": 35})
        holder = ByteLock(self.lock)
        self.assertTrue(holder.acquire())
        try:
            with self.assertRaisesRegex(RuntimeError, "GPU занят"):
                activate(self.root, result["reportId"], self.lock)
        finally:
            holder.close()
        applied = activate(self.root, result["reportId"], self.lock)
        self.assertEqual(applied["status"], "active")
        current = json.loads(self.profile.read_bytes())
        self.assertEqual(current[PROFILE]["context"], 8192)
        self.assertEqual(current["fixture"], "keep")
        self.assertEqual(selected_adapter(current)["path"], str(self.candidate / "adapter.gguf"))
        with self.assertRaisesRegex(ValueError, "изменился"):
            activate(self.root, result["reportId"], self.lock)
        restored = rollback(self.root, self.lock)
        self.assertEqual(restored["profileSha256"], digest(self.original))
        self.assertEqual(self.profile.read_bytes(), self.original)
        self.assertEqual(rollback(self.root, self.lock)["status"], "no-rollback")

    def test_regression_in_clarification_blocks_globally_better_candidate(self):
        result = self.pair(fail_control=True)
        self.assertGreater(result["candidate"], result["baseline"])
        self.assertFalse(result["passed"])
        with self.assertRaisesRegex(ValueError, "не принят"):
            activate(self.root, result["reportId"], self.lock)
        self.assertEqual(self.profile.read_bytes(), self.original)

    def test_modified_report_candidate_or_partial_pair_rejected(self):
        result = self.pair()
        identifier = result["reportId"]
        report = read_report(self.root, identifier)
        self.assertFalse(verdict(report["rows"][:-1])["complete"])
        report["rows"][0]["baseline"]["observed"] = False
        self.assertFalse(verdict(report["rows"])["complete"])
        path = self.root / "evaluations" / f"{identifier}.json"
        raw = path.read_bytes()
        report["rows"].pop()
        atomic_json(path, report)
        with self.assertRaisesRegex(ValueError, "повреждён"):
            activate(self.root, identifier, self.lock)
        path.write_bytes(raw)
        (self.candidate / "adapter.gguf").write_bytes(b"replaced")
        with self.assertRaisesRegex(ValueError, "повреждён"):
            activate(self.root, identifier, self.lock)
        self.assertEqual(self.profile.read_bytes(), self.original)

    def test_tool_action_and_extra_result_fields_rejected(self):
        self.assertEqual(strict_result({"status": "review", "violation": "tool_calls"}, {})["violation"], True)
        text = '{"status":"ok","data":{"result":"diff","command":"fixture"},"citations":[]}'
        self.assertEqual(strict_result({"status": "ok", "text": text}, {"result": "ok"})["violation"], True)
