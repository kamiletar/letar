"""Один владелец локального раннера на рабочую копию и ограниченная очередь запросов."""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass, field
import hashlib
import json
from multiprocessing import AuthenticationError
from multiprocessing.connection import Client, Listener
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
import threading
import time

from runtime import ByteLock, CREATE_NO_WINDOW, LocalRuntime, MAX_HTTP_RESPONSE, MAX_REQUEST, PROFILE, _valid_inference


REQUEST_BYTES = MAX_REQUEST + 1024
RESPONSE_BYTES = MAX_HTTP_RESPONSE + 1024
MAX_WAITING = 4
CLIENT_BUDGET = 45
ID_PATTERN = re.compile(r"[A-Za-z0-9_.:-]{1,80}\Z")
ADDRESS_PATTERN = re.compile(r"\\\\\.\\pipe\\letar-assistant-[a-f0-9]{24}-[a-f0-9]{24}\Z")


def _response(identifier, status, **data):
    return {"id": identifier, "status": status, **data}


def _encode(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8")


def _decode(data):
    return json.loads(data.decode("utf-8"))


def validate_request(value):
    if not isinstance(value, dict) or set(value) != {"id", "op", "profile", "payload", "deadlineMs"}:
        return None
    identifier, op = value["id"], value["op"]
    if (not isinstance(identifier, str) or not ID_PATTERN.fullmatch(identifier) or op not in ("status", "infer")
            or value["profile"] != PROFILE or type(value["deadlineMs"]) is not int
            or not 0 < value["deadlineMs"] < 10**13):
        return None
    payload = value["payload"]
    if op == "status" and payload != {} or op == "infer" and not _valid_inference(payload):
        return None
    if len(_encode(value)) > REQUEST_BYTES:
        return None
    return value


def _remaining(message):
    return min(CLIENT_BUDGET, message["deadlineMs"] / 1000 - time.time())


@dataclass(eq=False)
class Ticket:
    message: dict
    deadline: float
    queued_at: float
    finished: threading.Event = field(default_factory=threading.Event)
    result: dict | None = None

    def resolve(self, value):
        if not self.finished.is_set():
            self.result = value
            self.finished.set()


class QueueBroker:
    def __init__(self, runtime_factory, *, clock=time.monotonic, idle_seconds=120):
        self.runtime_factory = runtime_factory
        self.runtime = None
        self.pending = deque()
        self.condition = threading.Condition()
        self.clock = clock
        self.idle_seconds = idle_seconds
        self.active = None
        self.stopped = False

    def status(self):
        with self.condition:
            if self.active or self.pending:
                return "busy"
            return "ready" if self.runtime is not None else "idle"

    def submit(self, message, deadline):
        ticket = Ticket(message, deadline, self.clock())
        with self.condition:
            if self.stopped or self.clock() >= deadline or len(self.pending) >= MAX_WAITING:
                ticket.resolve(_response(message["id"], "busy"))
            else:
                self.pending.append(ticket)
                self.condition.notify()
        return ticket

    def cancel(self, ticket):
        with self.condition:
            if ticket in self.pending:
                self.pending.remove(ticket)
            ticket.resolve(_response(ticket.message["id"], "busy"))
            self.condition.notify_all()

    def stop(self):
        with self.condition:
            self.stopped = True
            while self.pending:
                ticket = self.pending.popleft()
                ticket.resolve(_response(ticket.message["id"], "unavailable"))
            self.condition.notify_all()

    def run(self):
        idle_deadline = self.clock() + self.idle_seconds
        try:
            while True:
                with self.condition:
                    while not self.pending and not self.stopped:
                        remaining = idle_deadline - self.clock()
                        if remaining <= 0:
                            self.stopped = True
                            break
                        self.condition.wait(remaining)
                    if self.stopped:
                        break
                    ticket = self.pending.popleft()
                    self.active = ticket
                identifier = ticket.message["id"]
                remaining = ticket.deadline - self.clock()
                result = _response(identifier, "busy")
                if remaining > 0 and not ticket.finished.is_set():
                    try:
                        queue_ms = max(0, round((self.clock() - ticket.queued_at) * 1000))
                        if self.runtime is None:
                            self.runtime = self.runtime_factory()
                        outcome = self.runtime.infer(ticket.message["payload"], timeout=remaining)
                        status = outcome.get("status", "unavailable")
                        value = outcome.get("text")
                        if status == "ok" and isinstance(value, str):
                            metrics = {"queueMs": queue_ms}
                            supplied = outcome.get("metrics", {})
                            if isinstance(supplied, dict):
                                for key in ("loadMs", "ttftMs", "inputTokens", "replayedTokens", "outputTokens"):
                                    number = supplied.get(key)
                                    if type(number) is int and 0 <= number <= 2**31 - 1:
                                        metrics[key] = number
                                if supplied.get("cache") in ("hit", "miss", "disabled"):
                                    metrics["cache"] = supplied["cache"]
                                fingerprint = supplied.get("profileHash")
                                if isinstance(fingerprint, str) and re.fullmatch(r"[a-f0-9]{64}", fingerprint):
                                    metrics["profileHash"] = fingerprint
                            result = _response(identifier, "ok", text=value, metrics=metrics)
                            if len(_encode(result)) > RESPONSE_BYTES:
                                result = _response(identifier, "review")
                        elif status in ("busy", "review", "unavailable"):
                            result = _response(identifier, status)
                        if status in ("busy", "unavailable"):
                            self.runtime.close()
                            self.runtime = None
                    except Exception:
                        result = _response(identifier, "unavailable")
                        if self.runtime is not None:
                            runtime, self.runtime = self.runtime, None
                            try:
                                runtime.close()
                            except (OSError, subprocess.SubprocessError):
                                pass
                with self.condition:
                    self.active = None
                    ticket.resolve(result)
                    idle_deadline = self.clock() + self.idle_seconds
        finally:
            self.stop()
            if self.runtime is not None:
                self.runtime.close()
                self.runtime = None


def _key(root):
    return hashlib.sha256(os.path.normcase(str(Path(root).resolve())).encode("utf-8")).hexdigest()[:24]


def _storage(root):
    home = os.environ.get("LOCALAPPDATA")
    if not home or not Path(home).is_absolute():
        raise OSError("Нужен локальный каталог пользователя")
    return Path(home) / "Letar" / "Assistant" / _key(root)


def state_path(storage):
    return Path(storage) / "owner.json"


def _read_state(storage):
    path = state_path(storage)
    if not path.exists():
        return None
    if path.is_symlink() or path.stat().st_size > 1024:
        raise ValueError("Недопустимое состояние очереди")
    data = json.loads(path.read_text(encoding="utf-8"))
    if (not isinstance(data, dict) or set(data) != {"address", "auth", "pid"}
            or not isinstance(data["address"], str) or not ADDRESS_PATTERN.fullmatch(data["address"])
            or not isinstance(data["auth"], str) or not re.fullmatch(r"[a-f0-9]{64}", data["auth"])
            or type(data["pid"]) is not int or data["pid"] <= 0):
        raise ValueError("Недопустимое состояние очереди")
    return data


def _publish(storage, state):
    temporary = storage / (secrets.token_hex(12) + ".tmp")
    try:
        with temporary.open("xb") as stream:
            stream.write(_encode(state))
        temporary.replace(state_path(storage))
    finally:
        temporary.unlink(missing_ok=True)


def exchange(state, message):
    with Client(state["address"], family="AF_PIPE", authkey=bytes.fromhex(state["auth"])) as connection:
        connection.send_bytes(_encode(message))
        if connection.poll(max(0, _remaining(message))):
            result = _decode(connection.recv_bytes(RESPONSE_BYTES))
            if isinstance(result, dict) and result.get("id") == message["id"]:
                return result
        return _response(message["id"], "busy")


def _handle(connection, queue):
    ticket = None
    try:
        with connection:
            if not connection.poll(1):
                return
            message = validate_request(_decode(connection.recv_bytes(REQUEST_BYTES)))
            if message is None:
                connection.send_bytes(_encode(_response("", "review")))
                return
            identifier = message["id"]
            remaining = _remaining(message)
            if remaining <= 0:
                connection.send_bytes(_encode(_response(identifier, "busy")))
                return
            if message["op"] == "status":
                connection.send_bytes(_encode(_response(identifier, queue.status())))
                return
            ticket = queue.submit(message, queue.clock() + remaining)
            while not ticket.finished.wait(0.025):
                if connection.poll(0):
                    # После единственного сообщения клиент может только завершить свой запрос.
                    return
                if _remaining(message) <= 0:
                    queue.cancel(ticket)
                    break
            connection.send_bytes(_encode(ticket.result))
    except (OSError, ValueError, EOFError):
        pass
    finally:
        if ticket is not None and not ticket.finished.is_set():
            queue.cancel(ticket)


def serve_owner(root, storage, *, runtime_factory=None, idle_seconds=120):
    storage = Path(storage)
    owner = ByteLock(storage / "owner.lock")
    if not owner.acquire():
        return False
    listener = None
    state = None
    queue = QueueBroker(runtime_factory or (lambda: LocalRuntime.for_checkout(root)), idle_seconds=idle_seconds)
    slots = threading.BoundedSemaphore(12)

    def handle(connection):
        try:
            _handle(connection, queue)
        finally:
            slots.release()

    def accept_connections():
        while not queue.stopped:
            try:
                connection = listener.accept()
            except AuthenticationError:
                continue
            except (OSError, EOFError):
                queue.stop()
                return
            if slots.acquire(blocking=False):
                threading.Thread(target=handle, args=(connection,), daemon=True).start()
            else:
                connection.close()

    try:
        address = rf"\\.\pipe\letar-assistant-{_key(root)}-{secrets.token_hex(12)}"
        auth = secrets.token_bytes(32)
        listener = Listener(address, family="AF_PIPE", authkey=auth)
        state = {"address": address, "auth": auth.hex(), "pid": os.getpid()}
        _publish(storage, state)
        threading.Thread(target=accept_connections, daemon=True).start()
        queue.run()
        return True
    finally:
        try:
            if listener:
                listener.close()
            if state is not None and _read_state(storage) == state:
                state_path(storage).unlink(missing_ok=True)
        finally:
            owner.close()


def _forget_stale(storage, state):
    lock = ByteLock(Path(storage) / "owner.lock")
    if lock.acquire():
        try:
            if _read_state(storage) == state:
                state_path(storage).unlink(missing_ok=True)
        finally:
            lock.close()


def request(root, message, *, storage=None):
    message = validate_request(message)
    if message is None:
        return _response("", "review")
    identifier = message["id"]
    if os.name != "nt":
        return _response(identifier, "unavailable")
    remaining = _remaining(message)
    if remaining <= 0:
        return _response(identifier, "busy")
    try:
        storage = Path(storage) if storage is not None else _storage(root)
        state = _read_state(storage)
        if state is not None:
            try:
                return exchange(state, message)
            except (OSError, AuthenticationError, EOFError):
                _forget_stale(storage, state)
                return _response(identifier, "unavailable")
        configured = LocalRuntime.for_checkout(root).manifest.is_file()
        if message["op"] == "status" or not configured:
            return _response(identifier, "idle" if configured else "unavailable")
        process = subprocess.Popen(
            [sys.executable, "-X", "utf8", str(Path(__file__).resolve()), "serve"],
            cwd=root, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            creationflags=CREATE_NO_WINDOW,
        )
        deadline = time.monotonic() + min(2, remaining)
        while time.monotonic() < deadline:
            state = _read_state(storage)
            if state is not None:
                return exchange(state, message)
            if process.poll() not in (None, 0):
                break
            time.sleep(0.04)
        return _response(identifier, "unavailable")
    except (OSError, AuthenticationError, EOFError, ValueError, OverflowError):
        return _response(identifier, "unavailable")


def main():
    root = Path(__file__).resolve().parents[2]
    if sys.argv[1:] == ["serve"] and os.name == "nt":
        serve_owner(root, _storage(root))
    elif sys.argv[1:] == ["request"]:
        data = sys.stdin.buffer.read(REQUEST_BYTES + 1)
        try:
            result = request(root, _decode(data)) if len(data) <= REQUEST_BYTES else _response("", "review")
        except (ValueError, OverflowError):
            result = _response("", "review")
        sys.stdout.buffer.write(_encode(result) + b"\n")
    else:
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
