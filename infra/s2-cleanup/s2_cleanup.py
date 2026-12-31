"""Проверка диска s2. Без --apply только показывает план."""
import argparse
import json
import os
import re
import shutil
import subprocess
import time
from contextlib import ExitStack
from datetime import datetime
from pathlib import Path

HOME = Path('/home/deploy')
CACHE = HOME / '.cache/puppeteer'
GIB = 1024**3
TARGET = 20 * GIB
WEEK = 7 * 86400
# Только явно проверенные веб-репозитории. Службы БД сюда не добавлять.
WEB = set("""
aboi aira-web animatrona-landing animatrona-tracker aprel8008 archetest auth-hub
blog domain-auction-preview domwellbes driving-school dsperevod flora form-docs
form-example grandslamcup greenway kami kami-key-the-landing letar-landing mandala
mera mugcup notebook pravda starter-docs studio svoichuzhie time
""".split())
SHA = re.compile(r'([a-z0-9-]+):(?:[0-9a-f]{9}|[0-9a-f]{40})')
VERSION = r'(\d+\.\d+\.\d+\.\d+)'


def command(*args):
    return subprocess.check_output(args, text=True, timeout=300, stdin=subprocess.DEVNULL)


def docker(*args):
    return command('/usr/bin/docker', '--context', 'default', *args)


def available():
    return shutil.disk_usage('/').free


def busy():
    return bool(re.search(
        r'(^|[\s/])(deploy-affected\.sh|deploy-release\.sh|next-build|tsgo|nx|'
        r'bun install|next build|docker (buildx? build|build|compose .*build)|buildkitd)(\s|$)',
        command('ps', '-eo', 'args'), re.M))


def candidates(rows, active, used, cutoff):
    """Храним работающий релиз, все более новые и три предыдущих разных образа."""
    result = []
    for repo, current in active.items():
        versions = [r for r in rows if any(
            t.startswith(repo + ':') and SHA.fullmatch(t) for t in r['RepoTags'] or [])]
        stamp = next((r['Created'] for r in versions if r['Id'] == current), None)
        if stamp is None:
            continue
        older = sorted((r for r in versions if r['Created'] < stamp),
                       key=lambda r: r['Created'], reverse=True)
        for row in older[3:]:
            if (row['Id'] not in used and len(row['RepoTags']) == 1
                    and row['Created'] < min(cutoff, older[2]['Created'])):
                result.append((row['RepoTags'][0], row['Id']))
    return result


def inventory():
    # Не запрашиваем переменные окружения контейнеров.
    fmt = '[{{json .Image}},{{json .Config.Image}},{{json .State.Running}},{{json .Mounts}}]'
    ids = docker('ps', '-aq', '--no-trunc').split()
    if not ids:
        raise RuntimeError('Пустой список контейнеров')
    containers = docker('container', 'inspect', '-f', fmt, *ids).splitlines()
    used, running, mounts, refs = set(), {}, set(), set()
    for line in containers:
        image_id, ref, live, sources = json.loads(line)
        used.add(image_id)
        refs.add(ref)
        mounts.update(Path(m['Source']) for m in sources if m.get('Source'))
        name = ref.split(':')[0]
        if live and name in WEB and (SHA.fullmatch(ref) or ref == name + ':latest'):
            running.setdefault(name, set()).add(image_id)
    active = {k: next(iter(v)) for k, v in running.items() if len(v) == 1}
    ids = sorted(set(docker('image', 'ls', '-q', '--no-trunc').split()))
    if not ids:
        raise RuntimeError('Пустой список образов')
    fmt = '[{{json .Id}},{{json .RepoTags}},{{json .Created}}]'
    rows = []
    for line in docker('image', 'inspect', '-f', fmt, *ids).splitlines():
        image_id, tags, created = json.loads(line)
        if refs.intersection(tags or []):
            used.add(image_id)
        rows.append(dict(Id=image_id, RepoTags=tags,
                         Created=datetime.fromisoformat(created).timestamp()))
    return candidates(rows, active, used, time.time() - WEEK), mounts


def numbers(version):
    return tuple(map(int, version.split('.')))


def pinned():
    checkout = HOME / 'letar'
    versions = set(re.findall(r'"puppeteer(?:-core)?@([\d.]+)"', (checkout / 'bun.lock').read_text()))
    if len(versions) != 1:
        return None
    pattern = f'puppeteer-core@{versions.pop()}+*/node_modules/puppeteer-core/lib/puppeteer/revisions.js'
    revisions = set()
    for path in (checkout / 'node_modules/.bun').glob(pattern):
        revisions.update(re.findall(r"""(?:chrome:|['"]chrome-headless-shell['"]:)\s*['"]"""
                                    + VERSION + r"""['"]""", path.read_text()))
    return numbers(revisions.pop()) if len(revisions) == 1 else None


def obsolete(base, current, cutoff):
    """Только известная структура загрузок. Исключаем ссылки, профили и свежие версии."""
    if not current or base.resolve() != base:
        return
    for kind in ('chrome', 'chrome-headless-shell'):
        builds = {}
        for p in (base / kind).glob('linux-*'):
            match = re.fullmatch('linux-' + VERSION, p.name)
            if match and p.resolve() == p and (p / (kind + '-linux64') / kind).is_file():
                builds[numbers(match[1])] = p
        if current not in builds:
            continue
        previous = max((v for v in builds if v < current), default=current)
        for v in sorted(builds)[:-2]:
            p = builds[v]
            if v >= previous or p.stat().st_mtime >= cutoff:
                continue
            if list(p.iterdir()) != [p / (kind + '-linux64')]:
                continue
            if any(f.is_symlink() or f.name in {'Default', 'Local State', 'Cookies', 'Login Data',
                                                'User Data', 'History'} for f in p.rglob('*')):
                continue
            yield p


def browser_plan(mounts):
    mounts.update(Path(p) for p in command('findmnt', '-rn', '-o', 'TARGET').splitlines()
                  if p.startswith(str(CACHE)))
    if (any(p == CACHE or p in CACHE.parents or CACHE in p.parents for p in mounts)
            or str(CACHE) in command('ps', '-eo', 'args')):
        return []
    current = pinned()
    if not current:
        print('skip=unknown-browser-version')
        return []
    print('chrome=' + '.'.join(map(str, current)))
    return list(obsolete(CACHE, current, time.time() - WEEK))


def run(apply):
    before = available()
    print(f'free={before / GIB:.2f}GiB apply={apply}')
    if apply and before >= TARGET:
        print('skip=above-target')
        return
    if busy():
        print('skip=build')
        return
    images, mounts = inventory()
    browsers = browser_plan(mounts)
    print(f'images={images} browsers={[str(p.relative_to(CACHE)) for p in browsers]}')
    if not apply:
        return
    # Сначала старый кэш. Свежие слои нужны для быстрых повторных сборок.
    for age in (24, 0):
        if available() >= TARGET or busy():
            break
        if age == 0 and available() >= 10 * GIB:
            break
        options = ['--filter', 'until=24h'] if age else []
        print('builder', age, docker('builder', 'prune', '--all', '--force', *options).splitlines()[-1:])
    for ref, image_id in images:
        if available() >= TARGET or busy():
            break
        if (ref, image_id) in inventory()[0]:
            docker('image', 'rm', '--no-prune', ref)
            print('removed', ref)
    for path in browsers:
        if available() >= TARGET or busy():
            break
        if shutil.rmtree.avoids_symlink_attacks and path in browser_plan(inventory()[1]):
            shutil.rmtree(path)
            print('removed', path.relative_to(CACHE))
    after = available()
    print(f'free={after / GIB:.2f}GiB delta={(after - before) / GIB:.2f}GiB')
    if after < TARGET:
        print('warning=below-target')


def main():
    import fcntl
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true')
    opts = parser.parse_args()
    os.umask(0o077)
    if opts.apply and available() >= TARGET:
        print(f'skip=above-target free={available() / GIB:.2f}GiB')
        return
    with ExitStack() as stack:
        locks = [HOME / '.local/state/s2-cleanup.lock', HOME / '.studio-direct-release.lock',
                 HOME / '.kami-direct-release.lock', *Path('/tmp').glob('letar-deploy-*.lock')]
        for path in locks:
            fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
                         | (os.O_CREAT if HOME in path.parents else 0), 0o600)
            stack.callback(os.close, fd)
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                print('skip=lock')
                return
        run(opts.apply)


if __name__ == '__main__':
    main()
