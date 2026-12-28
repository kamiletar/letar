"""Снимок закреплённой ревизии со всеми подмодулями без локальных файлов Git."""

import io
from pathlib import Path
import subprocess
import tarfile


def git(repo, *args):
    return subprocess.check_output(["git", "-C", repo, *args], text=True)


def snapshot(repo, archive):
    head = git(repo, "rev-parse", "HEAD").strip()
    if head != "98e9efcbadeaddf691e4ee801bc0dba0d5526af6":
        raise ValueError("Ожидается libass-android v0.4.0")
    revisions = {".": head}
    for line in git(repo, "submodule", "status", "--recursive").splitlines():
        if not line.startswith(" "):
            raise ValueError(line)
        commit, path = line.split()[:2]
        revisions[path] = commit
    if len(revisions) != 10:
        raise ValueError("Ожидаются девять вложенных репозиториев")

    with tarfile.open(archive, "x:gz", compresslevel=5) as output:
        data = "".join(f"{sha}  {path}\n" for path, sha in revisions.items()).encode()
        info = tarfile.TarInfo("libass-android/REVISIONS.txt")
        info.size = len(data)
        output.addfile(info, io.BytesIO(data))
        for path, sha in revisions.items():
            prefix = "libass-android/" + ("" if path == "." else path + "/")
            cmd = ["git", "-C", repo / path, "archive", "--format=tar", "--prefix=" + prefix, sha]
            with subprocess.Popen(cmd, stdout=subprocess.PIPE) as process:
                with tarfile.open(fileobj=process.stdout, mode="r|") as files:
                    for member in files:
                        if not member.isdir():
                            output.addfile(member, files.extractfile(member) if member.isfile() else None)
                if process.wait():
                    raise RuntimeError(f"Ошибка git archive для {path}")


if __name__ == "__main__":
    snapshot(Path("libass-android"), "src.tar.gz")
