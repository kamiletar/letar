import ctypes
from ctypes import wintypes
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import unittest

from runtime import ByteLock, LocalRuntime, WindowsJobProcess


FAKE_SERVER = """
import json, sys
from http.server import BaseHTTPRequestHandler, HTTPServer
class Request(BaseHTTPRequestHandler):
    def reply(self, value):
        data = json.dumps(value).encode()
        self.send_response(200)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        assert self.path == '/health'
        self.reply({'status': 'ok'})
    def do_POST(self):
        assert self.path == '/v1/chat/completions'
        assert self.headers['Authorization'] == 'Bearer ' + sys.argv[2]
        value = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        self.reply({'choices': [{'message': {'content': value['messages'][-1]['content']}}]})
HTTPServer(('127.0.0.1', int(sys.argv[1])), Request).serve_forever()
"""


@unittest.skipUnless(os.name == "nt", "Проверка общей байтовой блокировки Windows")
class RuntimeTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.lock = self.root / "runs" / ".gpu.lock"
        self.manifest = self.root / "profiles.json"
        self.launches = []
        self.executable = self.root / "runner.exe"
        self.weights = self.root / "fixture.gguf"
        self.executable.write_bytes(b"fixture executable")
        self.weights.write_bytes(b"fixture weights")
        self.write_manifest()

    def write_manifest(self, wrong_hash=False):
        def asset(path):
            return {"path": str(path), "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}
        data = {"executable": asset(self.executable), "weights": asset(self.weights)}
        if wrong_hash:
            data["weights"]["sha256"] = "0" * 64
        self.manifest.write_text(json.dumps({"q35-base": data}), encoding="utf-8")

    def launch(self, command):
        self.launches.append(command)
        port = command[command.index("--port") + 1]
        key = command[command.index("--api-key") + 1]
        return WindowsJobProcess([sys.executable, "-c", FAKE_SERVER, port, key])

    def runtime(self, launcher=None):
        runtime = LocalRuntime(self.manifest, self.lock, launch=launcher or self.launch, startup_timeout=3)
        self.addCleanup(runtime.close)
        return runtime

    def test_two_processes_share_first_byte(self):
        self.lock.parent.mkdir()
        code = "import msvcrt, sys; f=open(sys.argv[1], 'a+b'); f.seek(0); msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1); print('ready', flush=True); sys.stdin.read()"
        other = subprocess.Popen([sys.executable, "-c", code, str(self.lock)], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        try:
            self.assertEqual(other.stdout.readline().strip(), b"ready")
            self.assertEqual(self.runtime().start(), "busy")
            self.assertEqual(self.launches, [])
            self.assertIsNone(other.poll())
        finally:
            other.communicate(b"", timeout=5)

    def test_one_launch_and_round_trip(self):
        runtime = self.runtime()
        self.assertEqual(runtime.start(), "ready")
        self.assertEqual(runtime.start(), "ready")
        self.assertEqual(len(self.launches), 1)
        command = self.launches[0]
        self.assertEqual(command[command.index("--host") + 1], "127.0.0.1")
        self.assertEqual(command[command.index("-np") + 1], "1")
        self.assertEqual(command[command.index("--cache-ram") + 1], "0")
        response = runtime.infer({"messages": [{"role": "user", "content": "проверка"}]}, timeout=2)
        self.assertEqual((response["status"], response["text"]), ("ok", "проверка"))
        self.assertEqual(response["metrics"]["loadMs"], 0)
        runtime.close()
        self.assertEqual(self.runtime().start(), "ready")

    def test_bad_hash_and_failed_worker_release_lock(self):
        self.write_manifest(wrong_hash=True)
        self.assertEqual(self.runtime().start(), "unavailable")
        self.assertEqual(self.launches, [])
        self.write_manifest()
        failed = self.runtime(lambda _: WindowsJobProcess([sys.executable, "-c", "raise SystemExit(3)"]))
        self.assertEqual(failed.start(), "unavailable")
        self.assertEqual(self.runtime().start(), "ready")

    def test_adapter_is_scoped_to_logs_and_profile_change_clears_slot(self):
        adapter = self.root / "candidate.gguf"
        adapter.write_bytes(b"fixture adapter")
        profile = json.loads(self.manifest.read_bytes())
        profile["q35-base"]["operations"] = {"analyze_logs": {
            "path": str(adapter), "sha256": hashlib.sha256(adapter.read_bytes()).hexdigest(),
        }}
        self.manifest.write_text(json.dumps(profile), encoding="utf-8")
        lease = ByteLock(self.lock)
        self.assertTrue(lease.acquire())
        self.addCleanup(lease.close)
        runtime = LocalRuntime(self.manifest, self.lock, launch=self.launch, startup_timeout=3, lease=lease)
        self.addCleanup(runtime.close)
        self.assertEqual(runtime.start(operation="analyze_logs"), "ready")
        self.assertIn("--lora", self.launches[-1])
        runtime.cached_prefix = "fixture"
        self.assertEqual(runtime.start(), "ready")
        self.assertNotIn("--lora", self.launches[-1])
        self.assertEqual(len(self.launches), 2)
        self.assertIsNone(runtime.cached_prefix)
        runtime.close()
        self.assertIsNotNone(lease.file)
        self.assertEqual(self.runtime().start(), "busy")

    def test_job_closes_descendant_when_owner_is_killed(self):
        pid_file = self.root / "child.pid"
        descendant = "import os, sys, time; from pathlib import Path; Path(sys.argv[1]).write_text(str(os.getpid())); time.sleep(60)"
        code = "import sys, time; from runtime import WindowsJobProcess; process=WindowsJobProcess([sys.executable, '-c', sys.argv[1], sys.argv[2]]); time.sleep(60)"
        owner = subprocess.Popen([sys.executable, "-c", code, descendant, str(pid_file)], cwd=Path(__file__).parent)
        kernel = ctypes.WinDLL("kernel32", use_last_error=True)
        kernel.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
        kernel.OpenProcess.restype = wintypes.HANDLE
        kernel.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]
        kernel.WaitForSingleObject.restype = wintypes.DWORD
        kernel.CloseHandle.argtypes = [wintypes.HANDLE]
        handle = None
        try:
            deadline = time.monotonic() + 5
            while not pid_file.exists() and time.monotonic() < deadline and owner.poll() is None:
                time.sleep(0.03)
            handle = kernel.OpenProcess(0x00100000, False, int(pid_file.read_text()))  # SYNCHRONIZE
            self.assertTrue(handle)
            owner.kill()
            owner.wait(5)
            self.assertEqual(kernel.WaitForSingleObject(handle, 5000), 0)
        finally:
            if owner.poll() is None:
                owner.kill()
                owner.wait(5)
            if handle:
                kernel.CloseHandle(handle)


if __name__ == "__main__":
    unittest.main()
