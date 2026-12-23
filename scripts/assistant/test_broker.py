import json
from multiprocessing import AuthenticationError
from multiprocessing.connection import Client
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import time
import unittest

from broker import QueueBroker, exchange, request, state_path, validate_request
from runtime import ByteLock


def message(identifier, op="infer", epoch=None):
    return {
        "id": identifier, "op": op, "profile": "q35-base",
        "payload": {"messages": [{"role": "user", "content": identifier}]} if op == "infer" else {},
        "deadlineMs": (int(time.time() * 1000) if epoch is None else epoch) + 10_000,
    }


class BrokerQueueTest(unittest.TestCase):
    def test_concurrent_subscribers_share_fifo_and_cancel_waiting_item(self):
        entered = threading.Event()
        released = threading.Event()
        calls = []
        resources = []
        now = [0.0]

        class Runtime:
            def __init__(self):
                resources.append("open")

            def infer(self, payload, timeout):
                calls.append(payload["messages"][0]["content"])
                entered.set()
                released.wait(2)
                return {"status": "ok", "text": "готово"}

            def close(self):
                resources.append("close")

        broker = QueueBroker(Runtime, clock=lambda: now[0], idle_seconds=0.05)
        worker = threading.Thread(target=broker.run, daemon=True)
        worker.start()
        try:
            running = broker.submit(message("first"), 5)
            self.assertTrue(entered.wait(2))
            self.assertEqual(broker.status(), "busy")
            waiting = [broker.submit(message(str(i)), 5) for i in range(4)]
            rejected = broker.submit(message("overflow"), 5)
            self.assertEqual(rejected.result, {"id": "overflow", "status": "busy"})
            broker.cancel(waiting[1])
            self.assertEqual(waiting[1].result, {"id": "1", "status": "busy"})
            released.set()
            self.assertTrue(running.finished.wait(2))
            for ticket in waiting:
                self.assertTrue(ticket.finished.wait(2))
            now[0] += 5
            worker.join(2)
            self.assertFalse(worker.is_alive())
            self.assertEqual(calls, ["first", "0", "2", "3"])
            self.assertEqual([waiting[i].result["id"] for i in [0, 2, 3]], ["0", "2", "3"])
            self.assertEqual(resources, ["open", "close"])
        finally:
            released.set()
            broker.stop()
            worker.join(2)

    def test_schema_and_expired_requests_do_not_start_runtime(self):
        broker = QueueBroker(lambda: self.fail("веса открылись"), clock=lambda: 5)
        expired = broker.submit(message("expired"), 4)
        self.assertEqual(expired.result, {"id": "expired", "status": "busy"})
        self.assertEqual(broker.status(), "idle")
        self.assertIsNone(validate_request({**message("bad"), "command": "fixture"}))
        self.assertIsNone(validate_request({**message("bad"), "payload": {"tools": []}}))


@unittest.skipUnless(os.name == "nt", "Именованный канал и блокировка Windows")
class PipeTest(unittest.TestCase):
    def test_two_starters_wrong_key_and_crash_do_not_release_foreign_gpu_lock(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            storage = root / "broker"
            gpu = ByteLock(root / "gpu.lock")
            self.assertTrue(gpu.acquire())
            code = """
from pathlib import Path
import sys
from broker import serve_owner
class Runtime:
    def infer(self, payload, timeout): return {'status': 'ok', 'text': 'fixture'}
    def close(self): pass
serve_owner(Path(sys.argv[1]), Path(sys.argv[2]), runtime_factory=Runtime, idle_seconds=3)
"""
            args = [sys.executable, "-X", "utf8", "-c", code, str(root), str(storage)]
            children = [subprocess.Popen(args, cwd=Path(__file__).parent) for _ in range(2)]
            try:
                address_file = state_path(storage)
                deadline = time.monotonic() + 5
                while not address_file.exists() and time.monotonic() < deadline:
                    time.sleep(0.03)
                state = json.loads(address_file.read_text(encoding="utf-8"))
                while sum(child.poll() is None for child in children) != 1 and time.monotonic() < deadline:
                    time.sleep(0.03)
                self.assertEqual(sum(child.poll() is None for child in children), 1)
                with self.assertRaises(AuthenticationError):
                    Client(state["address"], family="AF_PIPE", authkey=b"invalid-key-fixture")
                self.assertEqual(exchange(state, message("verified"))["id"], "verified")
                owner = next(child for child in children if child.pid == state["pid"])
                owner.kill()
                owner.wait(5)
                self.assertEqual(request(root, message("status", "status"), storage=storage)["status"], "unavailable")
                probe = ByteLock(gpu.path)
                self.assertFalse(probe.acquire())
                probe.close()
            finally:
                for child in children:
                    if child.poll() is None:
                        child.kill()
                    child.wait(5)
                gpu.close()


if __name__ == "__main__":
    unittest.main()
