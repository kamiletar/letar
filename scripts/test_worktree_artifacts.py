"""Проверки на настоящих дополнительных рабочих деревьях Git."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).with_name("worktree-artifacts.py").resolve()


class ArtifactsTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name).resolve()
        self.repo = self.base / "main"
        self.wt = self.base / "копия с пробелом"
        self.repo.mkdir()
        self.git("init", "-b", "main")
        self.git("config", "user.email", "test@example.invalid")
        self.git("config", "user.name", "Test")
        self.git("config", "commit.gpgSign", "false")
        (self.repo / ".gitignore").write_text("node_modules/\n.next/\n.env*\n")
        self.git("add", ".gitignore")
        self.git("commit", "-m", "base")
        self.git("worktree", "add", "-b", "topic", self.wt)
        self.build = self.wt / ".next"
        self.build.mkdir()
        self.file = self.build / "a.js"
        self.file.write_text("compiled")
        self.target = self.base / "shared"
        self.target.mkdir()
        self.marker = self.target / "keep"
        self.marker.write_text("original")

    def git(self, *args, cwd=None):
        return subprocess.check_output(["git", *args], cwd=cwd or self.repo, text=True,
                                       stderr=subprocess.PIPE).strip()

    def call(self, *args, fail=False, wt=None):
        result = subprocess.run([sys.executable, "-X", "utf8", SCRIPT, "--repo", self.repo,
                                 "--worktree", wt or self.wt, "--build", ".next", *args],
                                cwd=self.base, capture_output=True, encoding="utf8")
        self.assertEqual(result.returncode, 1 if fail else 0, result.stderr)
        self.assertEqual(self.marker.read_text(), "original")
        if fail:
            self.assertTrue(self.file.exists())
        return result.stdout.strip().splitlines()[-1] if not fail else None

    def link(self, path):
        if os.name == "nt":
            import _winapi
            _winapi.CreateJunction(str(self.target), str(path))
        else:
            path.symlink_to(self.target, target_is_directory=True)

    def test_junction_and_build(self):
        self.link(self.wt / "node_modules")
        self.link(self.build / "nested")
        args = ("--link", "node_modules")
        token = self.call(*args)
        self.assertTrue(self.file.exists())
        self.call(*args, "--apply", token)
        self.assertFalse(self.build.exists())
        self.assertFalse(os.path.lexists(self.wt / "node_modules"))
        self.git("worktree", "remove", self.wt)
        self.git("branch", "-d", "--", "topic")
        self.assertEqual(self.marker.read_text(), "original")

    def test_symlinks(self):
        try:
            (self.wt / "file-link").symlink_to(self.marker)
            (self.wt / "dir-link").symlink_to(self.target, target_is_directory=True)
            (self.build / "broken").symlink_to(self.target / "missing")
        except OSError as error:
            if getattr(error, "winerror", None) == 1314:
                self.skipTest("Windows не разрешает создание symlink")
            raise
        args = ("--link", "file-link", "--link", "dir-link")
        self.call(*args, "--apply", self.call(*args))
        for name in ["dir-link", "file-link", ".next"]:
            self.assertFalse(os.path.lexists(self.wt / name))

    def test_change_after_plan(self):
        token = self.call()
        (self.build / "new.js").write_text("another session")
        self.call("--apply", token, fail=True)

    def test_replaced_directory(self):
        folder = self.build / "nested"
        folder.mkdir()
        token = self.call()
        folder.rmdir()
        self.link(folder)
        self.call("--apply", token, fail=True)
        self.assertTrue(os.path.lexists(folder))

    def test_nonignored_and_unlisted(self):
        (self.wt / "dist").mkdir()
        self.call("--build", "dist", fail=True)
        (self.wt / "dist").rmdir()
        self.link(self.wt / "node_modules")
        self.call(fail=True)

    def test_changed_branch(self):
        token = self.call()
        self.git("switch", "-c", "other", cwd=self.wt)
        self.call("--apply", token, fail=True)

    def test_other_files(self):
        for name in [".env.local", "note", ".next/.env", ".next/.git"]:
            f = self.wt / name
            f.write_text("private")
            self.call(fail=True)
            f.unlink()

    def test_real_dependencies_and_escape(self):
        (self.wt / "node_modules").mkdir()
        self.call("--link", "node_modules", fail=True)
        self.call("--link", "../shared", fail=True)
        self.call("--build", str(self.target), fail=True)

    def test_link_as_parent(self):
        self.link(self.wt / "other")
        self.call("--build", "other/.next", fail=True)

    def test_target_also_selected(self):
        self.target = self.build
        self.link(self.wt / "other")
        self.call("--link", "other", fail=True)

    def test_ignored_secret_appears_before_apply(self):
        self.link(self.wt / "node_modules")
        args = ("--link", "node_modules")
        token = self.call(*args)
        (self.wt / ".env.local").write_text("other session")
        self.call(*args, "--apply", token, fail=True)
        self.assertTrue(os.path.lexists(self.wt / "node_modules"))

    def test_locked_and_primary(self):
        self.call(wt=self.repo, fail=True)
        self.git("worktree", "lock", self.wt)
        self.call(fail=True)

    def test_dirty_and_unmerged(self):
        f = self.wt / "new"
        f.write_text("source")
        self.git("add", "new", cwd=self.wt)
        self.call(fail=True)
        self.git("commit", "-m", "not merged", cwd=self.wt)
        self.call(fail=True)

    def test_tracked_output(self):
        self.git("add", "-f", ".next/a.js", cwd=self.wt)
        self.git("commit", "-m", "tracked", cwd=self.wt)
        self.git("merge", "--ff-only", "topic")
        self.call(fail=True)


if __name__ == "__main__":
    unittest.main()
