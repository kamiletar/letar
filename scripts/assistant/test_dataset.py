"""Тесты происхождения, неизменности и независимых эталонов партии."""

import copy
import json
from pathlib import Path
import tempfile
import unittest

from dataset import GROUPS, allocations, audit_splits, build_batch, file_bytes, generate, validate_batch


def feedback():
    return {"enabled": True, "version": 1, "totals": {"accepted": 6}, "outcomes": [],
            "failures": [{"tool": "analyze_logs", "code": "wrong_key", "profileHash": "1" * 64, "count": 6}]}


class DatasetTests(unittest.TestCase):
    def test_split_families_pilot_and_coverage(self):
        counts, _ = allocations(feedback())
        self.assertGreater(counts["single"], counts["dependency"])
        samples = generate(420, counts)
        first = samples["train"][0]["family"]
        audit_splits(samples, {"desk", "receipts"})
        with self.assertRaisesRegex(ValueError, "пилота"):
            audit_splits(samples, {first})
        duplicate = copy.deepcopy(samples)
        duplicate["holdout"][0]["family"] = first
        with self.assertRaisesRegex(ValueError, "пересечение выборок"):
            audit_splits(duplicate, set())
        samples["holdout"].pop()
        with self.assertRaisesRegex(ValueError, "покрытие"):
            audit_splits(samples, set())

    def test_real_checker_reproduces_both_splits_and_detects_tampering(self):
        with tempfile.TemporaryDirectory() as left, tempfile.TemporaryDirectory() as right:
            first = build_batch(feedback(), 420, Path(left))
            second = build_batch(feedback(), 420, Path(right))
            self.assertTrue(first["ready"])
            self.assertEqual(first, second)
            self.assertEqual(first["groups"]["holdout"], dict.fromkeys(GROUPS, 8))
            self.assertEqual(sum(first["groups"]["train"].values()), 96)
            batch = Path(left) / first["batchId"]
            manifest, rows = validate_batch(batch)
            self.assertEqual(manifest, first)
            self.assertEqual({len(rows["train"]), len(rows["holdout"])}, {96, 32})
            for row in rows["train"] + rows["holdout"]:
                self.assertEqual(set(row["input"]), {"instruction", "diagnostics"})
                self.assertNotIn('"answer"', json.dumps(row["input"]))
                self.assertNotIn('"result":', json.dumps(row["input"]))
            data = file_bytes(batch, "train.jsonl")
            (batch / "train.jsonl").write_bytes(data + b"\n")
            with self.assertRaisesRegex(ValueError, "сумма"):
                validate_batch(batch)

    def test_empty_replaced_source_and_disagreement_do_not_publish(self):
        with tempfile.TemporaryDirectory() as path:
            destination = Path(path)
            self.assertFalse(build_batch({**feedback(), "failures": []}, 420, destination)["ready"])
            with self.assertRaisesRegex(ValueError, "источник"):
                build_batch({**feedback(), "prompt": "замена"}, 420, destination)
            result = build_batch(feedback(), 420, destination,
                                 verify=lambda _: {"pilotHash": "0" * 64, "excluded": [], "outputs": []})
            self.assertEqual(result["reason"], "oracle-mismatch")
            self.assertEqual(list(destination.iterdir()), [])
