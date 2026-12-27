import io
import subprocess
import tempfile
import unittest
from pathlib import Path

from live import RATE, chunks, decode, events, wait_new


class LiveTest(unittest.TestCase):
    def test_pause_emits_before_full_window(self):
        pcm = b"\x00\x20" * RATE + bytes(RATE * 8)
        stream = io.BytesIO(pcm)
        parts = chunks(stream)
        first = next(parts)
        self.assertLess(stream.tell(), RATE * 3)
        self.assertEqual(first + b"".join(parts), pcm)

    def test_clicks_never_reach_model(self):
        click = b"\xff\x30" * (RATE // 25)
        pcm = (click + bytes(RATE)) * 8
        self.assertEqual(list(events(io.BytesIO(pcm), self.fail)),
                         [dict(event="end", seconds=4.32)])

    def test_brief_reply_and_followup(self):
        voice = b"\x00\x04" * (RATE // 4)
        pcm = bytes(14 * RATE) + voice + bytes(3 * RATE) + voice
        replies = iter(["Да.", "Да, на три дня."])
        brief, speech, end = events(io.BytesIO(pcm), lambda _: next(replies))
        self.assertTrue(brief["brief"])
        self.assertEqual(brief["text"], "Да.")
        self.assertNotIn("brief", speech)
        self.assertEqual(speech["text"], "Да, на три дня.")
        self.assertEqual(end["seconds"], 9)

    def test_short_fragment_waits_for_continuation(self):
        voice = b"\x00\x04" * (RATE // 4)
        pcm = voice + bytes(RATE) + voice + bytes(RATE)
        parts = list(chunks(io.BytesIO(pcm)))
        self.assertTrue(parts[0].startswith(voice + bytes(RATE) + voice))

    def test_repeated_acknowledgement_is_brief(self):
        stream = io.BytesIO(b"\x00\x04" * RATE)
        self.assertTrue(next(events(stream, lambda _: "Да, да."))["brief"])

    def test_long_phrase_splits_at_soft_syllable(self):
        loud = b"\x00\x20" * RATE
        pcm = loud * 5 + b"\x00\x03" * (RATE // 5) + loud * 3
        parts = list(chunks(io.BytesIO(pcm)))
        self.assertTrue(5 < len(parts[0]) / (2 * RATE) < 5.2)
        self.assertEqual(b"".join(parts), pcm)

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
