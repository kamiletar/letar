"""Локальный llama-server с общей блокировкой GPU и управляемым деревом процессов."""

from __future__ import annotations

import ctypes
from ctypes import wintypes
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import socket
import subprocess
import sys
import time
from urllib.error import URLError
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

if os.name == "nt":
    import msvcrt


PROFILE = "q35-base"
MAX_HTTP_RESPONSE = 64 * 1024
MAX_REQUEST = 128 * 1024
CREATE_NO_WINDOW = 0x08000000
JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x2000
JOB_OBJECT_EXTENDED_LIMIT_INFORMATION = 9
PROCESS_SET_QUOTA = 0x0100
PROCESS_TERMINATE = 0x0001


class _BasicLimits(ctypes.Structure):
    _fields_ = [
        ("process_time", ctypes.c_int64), ("job_time", ctypes.c_int64),
        ("flags", wintypes.DWORD), ("min_working_set", ctypes.c_size_t),
        ("max_working_set", ctypes.c_size_t), ("active_processes", wintypes.DWORD),
        ("affinity", ctypes.c_size_t), ("priority", wintypes.DWORD), ("scheduling", wintypes.DWORD),
    ]


class _ExtendedLimits(ctypes.Structure):
    _fields_ = [
        ("basic", _BasicLimits), ("io_counters", ctypes.c_uint64 * 6),
        ("process_memory", ctypes.c_size_t), ("job_memory", ctypes.c_size_t),
        ("peak_process_memory", ctypes.c_size_t), ("peak_job_memory", ctypes.c_size_t),
    ]


class _WindowsJob:
    def __init__(self):
        self.kernel = ctypes.WinDLL("kernel32", use_last_error=True)
        definitions = {
            "CreateJobObjectW": ([ctypes.c_void_p, wintypes.LPCWSTR], wintypes.HANDLE),
            "SetInformationJobObject": ([wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD], wintypes.BOOL),
            "OpenProcess": ([wintypes.DWORD, wintypes.BOOL, wintypes.DWORD], wintypes.HANDLE),
            "AssignProcessToJobObject": ([wintypes.HANDLE, wintypes.HANDLE], wintypes.BOOL),
            "CloseHandle": ([wintypes.HANDLE], wintypes.BOOL),
        }
        for name, (parameters, result) in definitions.items():
            function = getattr(self.kernel, name)
            function.argtypes = parameters
            function.restype = result
        self.handle = self.kernel.CreateJobObjectW(None, None)
        if not self.handle:
            raise ctypes.WinError(ctypes.get_last_error())
        limits = _ExtendedLimits()
        limits.basic.flags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
        if not self.kernel.SetInformationJobObject(
            self.handle, JOB_OBJECT_EXTENDED_LIMIT_INFORMATION, ctypes.byref(limits), ctypes.sizeof(limits),
        ):
            error = ctypes.get_last_error()
            self.close()
            raise ctypes.WinError(error)

    def attach(self, pid):
        process = self.kernel.OpenProcess(PROCESS_SET_QUOTA | PROCESS_TERMINATE, False, pid)
        if not process:
            raise ctypes.WinError(ctypes.get_last_error())
        try:
            if not self.kernel.AssignProcessToJobObject(self.handle, process):
                raise ctypes.WinError(ctypes.get_last_error())
        finally:
            self.kernel.CloseHandle(process)

    def close(self):
        if self.handle:
            self.kernel.CloseHandle(self.handle)
            self.handle = None


class WindowsJobProcess:
    """Передаёт программе запуска команду только после привязки к Job Object."""

    def __init__(self, command):
        self.job = _WindowsJob()
        self.process = None
        self.attached = False
        try:
            self.process = subprocess.Popen(
                [sys.executable, "-I", "-X", "utf8", str(Path(__file__).resolve()), "_spawn"],
                stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                creationflags=CREATE_NO_WINDOW,
            )
            self.job.attach(self.process.pid)
            self.attached = True
            self.process.stdin.write(json.dumps(command, ensure_ascii=False).encode("utf-8"))
            self.process.stdin.close()
        except BaseException:
            self.close()
            raise

    def poll(self):
        return self.process.poll() if self.process is not None else 1

    def close(self):
        self.job.close()
        if self.process is not None:
            try:
                # При сбое до присоединения Job Object не владеет программой запуска.
                if not self.attached and self.process.poll() is None:
                    self.process.kill()
                self.process.wait(timeout=5)
            finally:
                if self.process.stdin and not self.process.stdin.closed:
                    self.process.stdin.close()
                self.process = None


class ByteLock:
    def __init__(self, path: Path):
        self.path = path
        self.file = None

    def acquire(self):
        if os.name != "nt":
            raise OSError("Нужна байтовая блокировка Windows")
        self.path.parent.mkdir(parents=True, exist_ok=True)
        stream = self.path.open("a+b")
        stream.seek(0)
        try:
            msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            stream.close()
            return False
        self.file = stream
        return True

    def close(self):
        if self.file is None:
            return
        try:
            self.file.seek(0)
            msvcrt.locking(self.file.fileno(), msvcrt.LK_UNLCK, 1)
        finally:
            self.file.close()
            self.file = None


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _verify_asset(entry, deadline):
    if not isinstance(entry, dict) or set(entry) != {"path", "sha256"}:
        raise ValueError("Неполное описание профиля")
    expected, filename = entry["sha256"], entry["path"]
    if not isinstance(expected, str) or not re.fullmatch(r"[0-9a-fA-F]{64}", expected) or not isinstance(filename, str):
        raise ValueError("Некорректное описание профиля")
    path = Path(filename)
    if not path.is_absolute():
        raise ValueError("В манифесте нужен абсолютный локальный путь")
    path = path.resolve(strict=True)
    if not path.is_file() or str(path).startswith("\\\\"):
        raise ValueError("В профиле ожидается обычный локальный файл")
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        before = os.fstat(stream.fileno())
        named = path.stat()
        for block in iter(lambda: stream.read(4 * 1024 * 1024), b""):
            if time.monotonic() >= deadline:
                raise TimeoutError()
            digest.update(block)
        after = os.fstat(stream.fileno())
        current = path.stat()
    def identity(info):
        return info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns, info.st_birthtime_ns
    # На Windows fstat и stat могут сообщать разные ctime для открытого файла.
    if (digest.hexdigest() != expected.lower() or identity(before) != identity(current)
            or identity(before) != identity(after) or before.st_ctime_ns != after.st_ctime_ns
            or named.st_ctime_ns != current.st_ctime_ns):
        raise ValueError("Файл профиля изменился")
    return path


def _port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def _valid_inference(payload):
    if not isinstance(payload, dict) or set(payload) - {"messages", "max_tokens", "temperature", "cachePrefix", "operation"}:
        return False
    if "operation" in payload and payload["operation"] != "analyze_logs":
        return False
    if "cachePrefix" in payload and (not isinstance(payload["cachePrefix"], str)
                                    or not re.fullmatch(r"[a-f0-9]{64}", payload["cachePrefix"])):
        return False
    messages = payload.get("messages")
    if not isinstance(messages, list) or not 1 <= len(messages) <= 16:
        return False
    if any(not isinstance(message, dict) or set(message) != {"role", "content"}
           or message["role"] not in ("system", "user", "assistant") or not isinstance(message["content"], str)
           for message in messages):
        return False
    tokens, temperature = payload.get("max_tokens", 1024), payload.get("temperature", 0.0)
    return type(tokens) is int and 1 <= tokens <= 4096 and type(temperature) in (int, float) and 0 <= temperature <= 1


class LocalRuntime:
    def __init__(self, manifest: Path, lock: Path, *, launch=WindowsJobProcess, startup_timeout=45, lease=None):
        self.manifest = Path(manifest)
        self.lock = lease if lease is not None else ByteLock(Path(lock))
        self.borrowed_lock = lease is not None
        self.launch = launch
        self.startup_timeout = startup_timeout
        self.process = None
        self.port = None
        self.key = None
        self.profile_signature = None
        self.cached_prefix = None
        self.opener = build_opener(ProxyHandler({}), _NoRedirect())

    @classmethod
    def for_checkout(cls, root):
        artifacts = Path(root) / ".claude" / "artifacts"
        return cls(artifacts / "letar-assistant" / "profiles.json", artifacts / "qwen-lab" / "runs" / ".gpu.lock")

    def _profile_bytes(self):
        with self.manifest.open("rb") as stream:
            raw = stream.read(16 * 1024 + 1)
        if len(raw) > 16 * 1024:
            raise ValueError("Слишком большой манифест")
        return raw

    def _profile(self, profile, adapter_entry, deadline):
        # Формат: {"q35-base":{"executable":{"path":"C:/local/llama-server.exe","sha256":"…"},
        # "weights":{"path":"C:/local/model.gguf","sha256":"…"},"context":16384}}
        context = profile.get("context", 16384)
        if type(context) is not int or not 4096 <= context <= 32768:
            raise ValueError("Недопустимый размер контекста")
        executable = _verify_asset(profile["executable"], deadline)
        weights = _verify_asset(profile["weights"], deadline)
        if executable.suffix.lower() != ".exe" or weights.suffix.lower() != ".gguf":
            raise ValueError("Допустимы llama-server.exe и GGUF")
        adapter = _verify_asset(adapter_entry, deadline) if adapter_entry is not None else None
        if adapter is not None and adapter.suffix.lower() != ".gguf":
            raise ValueError("Ожидается адаптер GGUF")
        return executable, weights, context, adapter

    def _request(self, route, timeout, body=None):
        request = Request(f"http://127.0.0.1:{self.port}{route}", data=body, headers={
            "Authorization": f"Bearer {self.key}", "Content-Type": "application/json",
        })
        with self.opener.open(request, timeout=timeout) as response:
            data = response.read(MAX_HTTP_RESPONSE + 1)
        if len(data) > MAX_HTTP_RESPONSE:
            raise ValueError("Лимит ответа превышен")
        return json.loads(data)

    def start(self, timeout=None, operation=None):
        try:
            raw = self._profile_bytes()
            profile = json.loads(raw)[PROFILE]
            if not isinstance(profile, dict) or set(profile) - {"executable", "weights", "context", "operations"}:
                raise ValueError("Некорректный профиль")
            operations = profile.get("operations", {})
            if not isinstance(operations, dict) or set(operations) - {"analyze_logs"}:
                raise ValueError("Некорректные операции профиля")
            adapter_entry = operations.get(operation)
            signature = hashlib.sha256(raw + b"\0" + json.dumps(adapter_entry, sort_keys=True).encode()).digest()
        except (OSError, KeyError, ValueError, TypeError):
            self.close()
            return "unavailable"
        if self.process is not None and self.process.poll() is None and signature == self.profile_signature:
            if self.lock.file is not None:
                return "ready"
        self.close()
        if os.name != "nt":
            return "unavailable"
        deadline = time.monotonic() + min(timeout if timeout is not None else self.startup_timeout, self.startup_timeout)
        try:
            acquired = self.lock.file is not None if self.borrowed_lock else self.lock.acquire()
            if not acquired:
                return "busy"
            executable, weights, context, adapter = self._profile(profile, adapter_entry, deadline)
            self.port, self.key = _port(), secrets.token_urlsafe(24)
            command = [
                str(executable), "-m", str(weights), "--host", "127.0.0.1", "--port", str(self.port),
                "--api-key", self.key, "--no-ui", "--fit", "off", "-ngl", "99", "-c", str(context),
                "-np", "1", "--cache-ram", "0", "-b", "256", "-ub", "128", "--no-warmup",
            ]
            if adapter is not None:
                command.extend(("--lora", str(adapter)))
            if time.monotonic() >= deadline:
                raise TimeoutError()
            self.process = self.launch(command)
            while self.process.poll() is None and (remaining := deadline - time.monotonic()) > 0:
                try:
                    available = self._request("/health", min(0.5, remaining))
                    if isinstance(available, dict) and available.get("status") == "ok":
                        self.profile_signature = signature
                        return "ready"
                except (OSError, URLError, ValueError):
                    pass
                time.sleep(min(0.08, max(0, deadline - time.monotonic())))
        except (OSError, KeyError, ValueError, TypeError, subprocess.SubprocessError):
            pass
        self.close()
        return "unavailable"

    def infer(self, payload, timeout=45):
        if not _valid_inference(payload):
            self.cached_prefix = None
            return {"status": "review"}
        fields = dict(payload)
        prefix = fields.pop("cachePrefix", None)
        operation = fields.pop("operation", None)
        request = {"max_tokens": 1024, "temperature": 0.0, **fields, "stream": False, "cache_prompt": False}
        if len(json.dumps(request, ensure_ascii=False).encode()) > MAX_REQUEST or timeout <= 0:
            self.cached_prefix = None
            return {"status": "review"}
        deadline = time.monotonic() + timeout
        previous_process = self.process
        started = time.monotonic()
        status = self.start(timeout=timeout, operation=operation)
        load_ms = round((time.monotonic() - started) * 1000) if previous_process is not self.process else 0
        if status != "ready":
            return {"status": status}
        key = (self.profile_signature, prefix) if prefix else None
        reuse = key is not None and key == self.cached_prefix
        self.cached_prefix = None
        request["cache_prompt"] = reuse
        data = json.dumps(request, ensure_ascii=False).encode()
        try:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise TimeoutError()
            response = self._request("/v1/chat/completions", remaining, data)
            text = response["choices"][0]["message"]["content"]
            if response["choices"][0]["message"].get("tool_calls"):
                return {"status": "review", "violation": "tool_calls"}
            if not isinstance(text, str):
                return {"status": "review"}
            usage = response.get("usage")
            metrics = {"loadMs": load_ms}
            if self.profile_signature:
                metrics["profileHash"] = self.profile_signature.hex()
            if isinstance(usage, dict):
                for name, metric in (("prompt_tokens", "inputTokens"), ("completion_tokens", "outputTokens")):
                    count = usage.get(name)
                    if type(count) is int and 0 <= count <= 2**31 - 1:
                        metrics[metric] = count
            timings = response.get("timings")
            processed = timings.get("prompt_n") if isinstance(timings, dict) else None
            if type(processed) is int and 0 <= processed <= 2**31 - 1:
                metrics["replayedTokens"] = processed
            if key is None:
                metrics["cache"] = "disabled"
            elif not reuse:
                metrics["cache"] = "miss"
            elif "replayedTokens" in metrics and "inputTokens" in metrics:
                metrics["cache"] = "hit" if processed < metrics["inputTokens"] else "miss"
            self.cached_prefix = key
            return {"status": "ok", "text": text, "metrics": metrics}
        except (KeyError, IndexError, TypeError, ValueError):
            return {"status": "review"}
        except (OSError, URLError):
            self.close()
            return {"status": "unavailable"}

    def close(self):
        try:
            if self.process is not None:
                self.process.close()
        finally:
            self.process, self.port, self.key = None, None, None
            self.cached_prefix, self.profile_signature = None, None
            if not self.borrowed_lock:
                self.lock.close()


def _spawn():
    data = sys.stdin.buffer.read(32 * 1024 + 1)
    if not data or len(data) > 32 * 1024:
        return 2
    command = json.loads(data)
    if not isinstance(command, list) or not command or not all(isinstance(value, str) for value in command):
        return 2
    return subprocess.call(command, stdin=subprocess.DEVNULL, creationflags=CREATE_NO_WINDOW)


if __name__ == "__main__" and sys.argv[1:] == ["_spawn"] and os.name == "nt":
    raise SystemExit(_spawn())
