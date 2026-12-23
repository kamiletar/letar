"""План и точечная очистка собственных выходов сборки перед git worktree remove."""
import argparse
import hashlib
import os
from pathlib import Path
import stat
import subprocess
import sys

OUTPUTS = {".next", "dist", "build", "out-tsc", "coverage", ".turbo"}
PROTECTED = {".git", ".hg", ".svn", ".ssh", ".npmrc", "uploads", "secrets", "node_modules"}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def kind(info):
    if getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
        if info.st_reparse_tag == stat.IO_REPARSE_TAG_MOUNT_POINT:
            return "junction"
        require(info.st_reparse_tag == stat.IO_REPARSE_TAG_SYMLINK, "Неизвестный reparse point")
        return "link"
    if stat.S_ISLNK(info.st_mode):
        return "link"
    if stat.S_ISDIR(info.st_mode):
        return "dir"
    require(stat.S_ISREG(info.st_mode), "Специальный файл")
    return "file"


def identity(info):
    return (info.st_dev, info.st_ino, info.st_mode, getattr(info, "st_reparse_tag", 0))


def fingerprint(path, info):
    target = os.readlink(path) if kind(info) in ("link", "junction") else None
    if kind(info) == "junction":
        require(not target.casefold().startswith("\\\\?\\volume{"), "Точка подключения тома")
    return (identity(info), info.st_mtime_ns, info.st_ctime_ns, info.st_size, target)


def git(repo, *args):
    return subprocess.check_output(["git", "--no-optional-locks", "-C", repo, *args]).decode("utf8").rstrip("\n")


def verify(repo, root):
    listing = git(repo, "worktree", "list", "--porcelain", "-z").split("\0\0")
    matches = [item for item in listing[1:] if item and Path(item.split("\0")[0][9:]) == root]
    require(len(matches) == 1, "Нужна зарегистрированная дополнительная копия")
    record = matches[0]
    require(not any(s.startswith(("locked", "prunable")) for s in record.split("\0")), "Копия занята")
    require(kind((root / ".git").lstat()) == "file", "Неожиданный .git")
    common = ("rev-parse", "--path-format=absolute", "--git-common-dir")
    require(Path(git(repo, *common)) == Path(git(root, *common)), "Другой репозиторий")
    meta = Path(git(root, "rev-parse", "--absolute-git-dir"))
    require(meta.parent == Path(git(repo, *common)) / "worktrees", "Неожиданный Git-каталог")
    require(Path((meta / "gitdir").read_text(encoding="utf8").strip()) == root / ".git", "Обратная ссылка")
    for name in ["index.lock", "HEAD.lock", "MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD",
                 "rebase-apply", "rebase-merge", "sequencer", "BISECT_START", "locked"]:
        require(not os.path.lexists(meta / name), f"Git занят: {name}")
    head = git(root, "rev-parse", "HEAD")
    main = git(repo, "rev-parse", "--verify", "refs/heads/main")
    require("HEAD " + head in record.split("\0"), "HEAD изменился")
    git(repo, "merge-base", "--is-ancestor", head, main)
    return record, main


def plan(root, selected):
    # Обходим дерево от зарегистрированного корня. Пути из аргументов не открываем напрямую.
    tracked = set()
    dirs = set()
    for entry in git(root, "ls-files", "-v", "--stage", "-z").split("\0"):
        if not entry:
            continue
        fields, name = entry.split("\t", 1)
        tag, mode, _, stage = fields.split()
        require(tag == "H" and stage == "0" and mode != "120000", f"Особая запись индекса: {name}")
        tracked.add(name)
        if mode == "160000":
            dirs.add(name)
        dirs.update(p.as_posix() for p in Path(name).parents)

    actions = []
    found = set()
    ancestors = {}

    def visit(folder, inside=False):
        parent = folder.lstat()
        require(kind(parent) == "dir", f"Подмена каталога {folder}")
        ancestors[folder] = identity(parent)
        with os.scandir(folder) as stream:
            names = sorted(e.name for e in stream)
        for name in names:
            if folder == root and name == ".git":
                continue
            path = folder / name
            rel = path.relative_to(root).as_posix()
            info = path.lstat()
            typ = kind(info)
            require(info.st_dev == parent.st_dev, f"Другая файловая система: {rel}")
            require(name.casefold() not in {".git", ".hg", ".svn"}, f"Вложенный репозиторий: {rel}")
            choice = selected.get(rel)
            if choice:
                require(not inside and rel not in tracked and rel not in dirs, f"Пересечение: {rel}")
                found.add(rel)
            if inside or choice:
                lower = name.casefold()
                require(not lower.startswith(".env") and not lower.endswith((".pem", ".key", ".pfx", ".sqlite", ".db")),
                        f"Защищённый файл: {rel}")
                require(lower not in PROTECTED or (lower == "node_modules" and typ in ("link", "junction")),
                        f"Защищённый путь: {rel}")
                require(rel not in tracked and rel not in dirs, f"Отслеживаемый путь: {rel}")
                if choice == "link":
                    require(typ in ("link", "junction"), f"Не ссылка: {rel}")
                if choice == "build":
                    require(typ == "dir" and name in OUTPUTS, f"Не каталог сборки: {rel}")
                    git(root, "check-ignore", "-q", "--", rel + "/")
                if typ == "dir":
                    visit(path, True)
                actions.append((path, typ, fingerprint(path, info)))
            elif typ == "dir":
                require(rel in dirs, f"Неизвестный каталог: {rel}")
                visit(path)
            else:
                require(typ == "file" and rel in tracked, f"Неизвестный файл или ссылка: {rel}")

    visit(root)
    require(found == set(selected), "Путь не найден или проходит через ссылку")
    # Не разрешаем убрать цель другой операцией того же плана. Не разыменовываем ссылку.
    for path, typ, sig in actions:
        if typ in ("junction", "link"):
            target = sig[-1]
            if os.name == "nt":
                target = target.removeprefix("\\\\?\\").removeprefix("\\??\\")
            destination = Path(os.path.abspath(path.parent / target))
            require(not any(destination.is_relative_to(root / name) for name in selected),
                    f"Цель ссылки входит в план: {path}")
    require(not git(root, "status", "--porcelain=v1", "--ignore-submodules=none", "-uno"),
            "Изменён индекс или рабочие файлы")
    return actions, ancestors


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, required=True)
    parser.add_argument("--worktree", type=Path, required=True)
    parser.add_argument("--link", action="append", default=[])
    parser.add_argument("--build", action="append", default=[])
    parser.add_argument("--apply", metavar="PLAN")
    args = parser.parse_args()
    repo = args.repo.resolve(strict=True)
    root = args.worktree
    require(root.is_absolute() and ".." not in root.parts, "Требуется абсолютный путь")
    for parent in [*reversed(root.parents), root]:
        require(kind(parent.lstat()) == "dir", "Ссылка в пути к worktree")
    require(not Path.cwd().is_relative_to(root) and not repo.is_relative_to(root), "Выйди из копии")
    require(not {"GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_COMMON_DIR"}.intersection(os.environ),
            "Переопределены пути Git")
    selected = {}
    for category, paths in [("link", args.link), ("build", args.build)]:
        for name in paths:
            require(name and name not in selected and not Path(name).anchor and ".." not in Path(name).parts
                    and name == Path(name).as_posix() and "\\" not in name and ":" not in name, "Недопустимый путь")
            selected[name] = category
    require(selected, "Укажи свои ссылки или выходы сборки")
    state = verify(repo, root)
    actions, ancestors = plan(root, selected)
    token = hashlib.sha256(repr((root, state, selected, actions, ancestors)).encode()).hexdigest()
    if args.apply is None:
        for path, typ, sig in actions:
            print(typ, repr(path.relative_to(root).as_posix()), repr(sig[-1]) if sig[-1] else "")
        print("Объектов:", len(actions))
        print(token)
        return
    require(args.apply == token and state == verify(repo, root), "План устарел")
    for path, typ, before in actions:
        # Удаляем только перечисленные объекты снизу вверх. Новые файлы остановят rmdir.
        for parent in reversed(path.parents):
            if parent in ancestors:
                require(identity(parent.lstat()) == ancestors[parent], f"Подмена пути: {parent}")
            else:
                require(kind(parent.lstat()) == "dir", f"Подмена корня: {parent}")
        info = path.lstat()
        same = identity(info) == before[0] if typ == "dir" else fingerprint(path, info) == before
        require(same, f"Объект изменился: {path}")
        if typ in ("dir", "junction"):
            path.rmdir()
        else:
            path.unlink()
    print("Убрано объектов:", len(actions))


if __name__ == "__main__":
    try:
        run()
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(f"Уборка остановлена: {error}")
