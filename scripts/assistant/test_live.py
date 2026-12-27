import io
import subprocess
import tempfile
import unittest
from pathlib import Path

from live import RATE, chunks, decode, wait_new


class LiveTest(unittest.TestCase):
    def test_pause_and_tail(self):
        speech = b"\x00\x40" * RATE
        pcm = speech * 5 + bytes(RATE) + speech * 3
        parts = list(chunks(io.BytesIO(pcm)))
        self.assertEqual(b"".join(parts), pcm)
        self.assertTrue(5 <= len(parts[0]) / (2 * RATE) <= 5.5)

    def test_wait_ignores_old(self):
        with tempfile.TemporaryDirectory(dir=".claude/artifacts") as tmp:
            folder = Path(tmp)
            (folder / "old.webm").touch()
            new = folder / "новая.webm"
            with self.assertRaises(TimeoutError):
                wait_new(folder, 0.01)
            self.assertEqual(wait_new(folder, 3, new.touch), new)

    def test_multiple_new_files(self):
        with tempfile.TemporaryDirectory(dir=".claude/artifacts") as tmp:
            folder = Path(tmp)

            def start():
                (folder / "one.webm").touch()
                (folder / "two.webm").touch()

            with self.assertRaisesRegex(RuntimeError, "Несколько"):
                wait_new(folder, 3, start)

    def test_growing_webm(self):
        data = subprocess.check_output([
            "ffmpeg", "-v", "error", "-f", "lavfi", "-i", "sine=duration=15",
            "-c:a", "libopus", "-f", "webm", "pipe:1",
        ])
        with tempfile.TemporaryDirectory(dir=".claude/artifacts") as tmp:
            path = Path(tmp) / "запись.webm"
            split = len(data) * 3 // 4
            path.write_bytes(data[:split])
            with decode(path, 2) as stream:
                parts = chunks(stream)
                first = next(parts)
                with path.open("ab") as out:
                    out.write(data[split:])
                self.assertAlmostEqual(len(first + b"".join(parts)) / (2 * RATE), 15, places=2)

    def test_invalid_file(self):
        with tempfile.TemporaryDirectory(dir=".claude/artifacts") as tmp:
            path = Path(tmp) / "bad.webm"
            path.write_bytes(b"bad")
            with self.assertRaises(RuntimeError):
                with decode(path, 0) as stream:
                    stream.read()
