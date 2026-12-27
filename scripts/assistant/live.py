"""Локальный поток реплик из растущей записи Телемоста для letar-assistant."""

import argparse
from array import array
from contextlib import contextmanager
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
from threading import Event, Thread
import time

RATE = 16000
SECOND = RATE * 2
FRAME = SECOND // 50  # 20 мс моно PCM16
ACTIVE = 100 ** 2  # Средняя мощность при RMS около −50 дБFS


def wait_new(folder, timeout, ready=None):
    if not folder.is_dir():
        raise NotADirectoryError(folder)
    old = set(folder.glob("*.webm"))
    if ready:
        ready()
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        found = {path for path in folder.glob("*.webm")
                 if path not in old and path.is_file() and not path.is_symlink()}
        if len(found) > 1:
            raise RuntimeError("Несколько новых записей, укажите путь явно")
        if found:
            return found.pop()
        time.sleep(0.25)
    raise TimeoutError("Новая запись не появилась")


def feed(path, target, idle, stop):
    # Временный конец файла не означает конец потока для демультиплексора.
    with target, path.open("rb") as source:
        identity = os.fstat(source.fileno())
        last = time.monotonic()
        while not stop.is_set():
            block = source.read(65536)
            if block:
                target.write(block)
                target.flush()
                last = time.monotonic()
                continue
            current = path.stat()
            if not os.path.samestat(current, identity) or current.st_size < source.tell():
                raise RuntimeError("Файл заменён или обрезан")
            if time.monotonic() - last >= idle:
                break
            stop.wait(0.25)


@contextmanager
def decode(path, idle, stop=None):
    stop = stop or Event()
    errors = []
    command = [
        "ffmpeg", "-nostdin", "-v", "error", "-f", "webm", "-analyzeduration", "500000",
        "-i", "pipe:0", "-map", "0:a:0", "-ac", "1", "-ar", str(RATE),
        "-f", "s16le", "pipe:1",
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE) as process:
        def pump():
            try:
                feed(path, process.stdin, idle, stop)
            except Exception as error:
                errors.append(error)

        worker = Thread(target=pump)
        worker.start()
        try:
            yield process.stdout
        except BaseException:
            process.kill()
            raise
        finally:
            stop.set()
            if process.poll() is None:
                process.stdout.close()
            worker.join()
        if errors and not isinstance(errors[0], BrokenPipeError):
            raise errors[0]
        if process.wait() or errors:
            raise RuntimeError("FFmpeg не смог прочитать аудиодорожку")


def power(frame):
    samples = array("h", frame)
    return sum(x * x for x in samples) / len(samples)


def chunks(stream):
    pending = bytearray()
    levels = []
    quiet = 0
    while True:
        frame = stream.read(FRAME)
        if not frame:
            if pending:
                yield bytes(pending)
            return
        pending.extend(frame)
        levels.append(power(frame))
        quiet = quiet + 1 if levels[-1] < ACTIVE else 0
        # После короткого звука ждём продолжение до 1,2 с, после фразы — 360 мс.
        if (quiet in (18, 60) and len(levels) > quiet
                and (quiet == 60 or sum(x >= ACTIVE for x in levels) >= 20)):
            cut = len(levels)
        elif len(levels) == 300:
            # Без пауз режем в самом тихом месте последних двух секунд.
            # При одинаковой громкости оставляем максимально длинное окно.
            cut = min(range(300, 200, -1), key=lambda i: sum(levels[i-4:i]))
            if cut < 300:
                cut -= 2
        else:
            continue
        yield bytes(pending[:cut * FRAME])
        del pending[:cut * FRAME]
        del levels[:cut]
        quiet = min(quiet, len(levels))


def has_signal(pcm):
    # Минимум 100 мс активности в пределах 200 мс. Отдельные щелчки не суммируем.
    window = []
    for pos in range(0, len(pcm), FRAME):
        window.append(power(pcm[pos:pos + FRAME]) >= ACTIVE)
        if sum(window) >= 5:
            return True
        window = window[-9:]
    return False


def events(stream, recognize):
    count = 0
    for pcm in chunks(stream):
        start = count
        count += len(pcm)
        if not has_signal(pcm):
            continue
        text = recognize(pcm)
        if text:
            item = dict(event="speech", start=start / SECOND, end=count / SECOND, text=text)
            words = [word.strip(" .!?…,—-") for word in text.casefold().split()]
            if len(words) == 1 or all(word in {"да", "нет", "угу", "ага", "мгм"} for word in words):
                item["brief"] = True
            yield item
    if not count:
        raise RuntimeError("Нет декодированного звука")
    yield dict(event="end", seconds=count / SECOND)


def recognizer():
    import gigaam
    import numpy as np
    import torch

    torch.set_num_threads(4)
    model = gigaam.load_model("v4_rnnt", device="cpu")

    @torch.inference_mode()
    def recognize(pcm):
        audio = np.frombuffer(pcm, dtype="<i2").astype("float32") / 32768
        wave = torch.from_numpy(np.pad(audio, (0, max(0, RATE - len(audio)))))
        encoded, lengths = model.forward(wave.unsqueeze(0), torch.tensor([len(wave)]))
        return model.decode(encoded, lengths)["e2e"][0].strip()

    return recognize


def emit(event, **fields):
    print(json.dumps(dict(event=event, **fields), ensure_ascii=False), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("file", nargs="?", type=Path)
    source.add_argument("--wait", type=Path, metavar="DIR", help="Ждать новый WebM до 15 минут")
    parser.add_argument("--idle", type=int, default=30, help="Секунд без роста, 0 для готового файла")
    args = parser.parse_args()
    if args.idle < 0:
        parser.error("--idle должен быть неотрицательным")
    if args.wait:
        path = wait_new(args.wait, 900, lambda: emit("waiting"))
    else:
        path = args.file
    if not path.is_file() or path.suffix.lower() != ".webm":
        parser.error("Нужен существующий файл WebM")
    emit("loading", file=path.name)
    recognize = recognizer()
    stop = Event()
    signal.signal(signal.SIGINT, lambda *_: stop.set())
    with decode(path, args.idle, stop) as stream:
        for item in events(stream, recognize):
            if item["event"] == "end":
                break
            emit(**item)
    # Сначала проверяем код выхода FFmpeg и ошибку чтения в decode.
    emit(**item)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    runtime = Path.home() / ".letar/transcribe-call"
    python = runtime / "Scripts/python.exe"
    if python.is_file() and Path(sys.prefix).resolve() != runtime.resolve():
        sys.exit(subprocess.call([str(python), __file__, *sys.argv[1:]]))
    main()
