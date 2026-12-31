"""Проверка диска s2. Без --apply только показывает план."""
import argparse
import json
import os
import re
import shutil
import subprocess
import time
import tempfile
from contextlib import ExitStack
from datetime import datetime
from pathlib import Path

HOME = Path('/home/deploy')
CACHE = HOME / '.cache/puppeteer'
GIB = 1024**3
TARGET = 20 * GIB
CRITICAL = 10 * GIB
ALERT = HOME / '.local/state/s2-cleanup.telegram-sent'
WEEK = 7 * 86400
# Только явно проверенные веб-репозитории. Службы БД сюда не добавлять.
WEB = set("""
aboi aira-web animatrona-landing animatrona-tracker aprel8008 archetest auth-hub
blog domain-auction-preview domwellbes driving-school dsperevod flora form-docs
form-example grandslamcup greenway kami kami-key-the-landing letar-landing mandala
mera mugcup notebook pravda starter-docs studio svoichuzhie time
""".split())
SHA = re.compile(r'([a-z0-9-]+):(?:[0-9a-f]{7,12}|[0-9a-f]{40})')
VERSION = r'(\d+\.\d+\.\d+\.\d+)'


def command(*args):
    return subprocess.check_output(args, text=True, timeout=300, stdin=subprocess.DEVNULL)


def docker(*args):
    return command('/usr/bin/docker', '--context', 'default', *args)


def available():
    return shutil.disk_usage('/').free


# Реквизиты остаются внутри Dashboard. В stdin передаём только текст предупреждения.
TELEGRAM_JS = r"""
const { TELEGRAM_API_ROOT, TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat_id } = process.env
const root = (TELEGRAM_API_ROOT || 'https://api.telegram.org').replace(/\/$/, '')
async function request(method, data) {
  const response = await fetch(root + '/bot' + token + '/' + method, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  })
  if (!response.ok) throw Error()
  const body = await response.json()
  if (body.ok !== true) throw Error()
  return body.result
}
async function send() {
  if (!token || !chat_id || !['https://tg-proxy.letar.best', 'https://api.telegram.org'].includes(root))
    throw Error()
  const chat = await request('getChat', { chat_id })
  if (chat.type !== 'private') throw Error()
  const text = require('node:fs').readFileSync(0, 'utf8')
  const sent = await request('sendMessage', { chat_id, text })
  if (!sent.message_id) throw Error()
}
send().catch(() => { process.exitCode = 1 })
"""


def send_telegram(text):
    try:
        result = subprocess.run(
            ['/usr/bin/docker', '--context', 'default', 'exec', '-i', 'dashboard-app',
             'node', '-e', TELEGRAM_JS],
            input=text.encode(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            timeout=25, check=False)
        return result.returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        return False


def notify(before, after):
    if after >= CRITICAL:
        ALERT.unlink(missing_ok=True)
        return
    if ALERT.exists():
        print('telegram=already-sent')
        return

    def size(value):
        # Не округлять 9,999 ГиБ до 10,00 при срабатывании порога.
        return f'{(value * 100 // GIB) / 100:.2f}'.replace('.', ',')

    text = (f'⚠️ На s2 после автоочистки свободно {size(after)} ГиБ из требуемых 10 ГиБ.\n'
            f'До очистки было {size(before)} ГиБ. Проверьте, что занимает место на диске.')
    if send_telegram(text):
        ALERT.touch(mode=0o600, exist_ok=False)
        print('telegram=sent')
    else:
        print('telegram=failed retry=next-cleanup')


def busy():
    return bool(re.search(
        r'(^|[\s/])(deploy-affected\.sh|deploy-release\.sh|next-build|tsgo|nx|'
        r'bun install|next build|docker (buildx? build|build|compose .*build)|buildkitd)(\s|$)',
        command('ps', '-eo', 'args'), re.M))


HISTORY = HOME / '.local/state/s2-releases.json'
ROLLBACK = re.compile(r'[a-z0-9-]+:rollback-[0-9]+')
MAX_GAP = 90 * 60


def observe(history, healthy, used, now):
    """Два наблюдения одного запуска. После разрыва заново накапливаем историю."""
    for repo in set(history) | set(healthy):
        state = history.setdefault(repo, {})
        if not 0 <= now - state.get('at', now) <= MAX_GAP:
            state.clear()
        success = state.setdefault('success', {})
        last = state.setdefault('last', {})
        for key in success:
            if key in used or key in state.get('used', []):
                last[key] = now
        state.update(at=now, used=sorted(used.intersection(success)))
        if repo not in healthy:
            state.pop('sample', None)
            continue
        key, started = healthy[repo]
        sample = state.get('sample')
        if not sample or sample[:2] != [key, started]:
            state['sample'] = [key, started, now]
        elif now - sample[2] >= 1800:
            success[key] = last[key] = now
            state['used'] = sorted(used.intersection(success))


def candidates(rows, active, used, cutoff, history):
    """Только отчёт. Неизвестные версии и неоднозначные теги защищены."""
    result = []
    for repo, current in active.items():
        state = history.get(repo, {})
        success = state.get('success', {})
        if current not in success or success[current] != state.get('at'):
            continue
        versions = {r['Id']: r for r in rows if any(
            t.startswith(repo + ':') and (SHA.fullmatch(t) or ROLLBACK.fullmatch(t))
            for t in r['RepoTags'] or [])}
        if current not in versions:
            continue
        previous = sorted((success[k] for k in versions if k in success and k != current),
                          reverse=True)
        if len(previous) < 3:
            continue
        for key, row in versions.items():
            tags = row['RepoTags']
            if (key in used or key == current or len(tags) != 1
                    or success.get(key, previous[2]) >= previous[2]
                    or row['Created'] >= versions[current]['Created']):
                continue
            stamps = [row['Created'], row['Tagged'], success[key], state['last'].get(key)]
            if all(t and 0 < t < cutoff for t in stamps):
                result.append((tags[0], key))
    return sorted(result)


def inventory(record=False):
    # Не запрашиваем переменные окружения контейнеров.
    fmt = '[{{json .Image}},{{json .Config.Image}},{{json .State.Running}},{{json .Mounts}},' \
          '{{json .State.StartedAt}},{{if .State.Health}}{{json .State.Health.Status}}{{else}}null{{end}}]'
    ids = docker('ps', '-aq', '--no-trunc').split()
    if not ids:
        raise RuntimeError('Пустой список контейнеров')
    containers = docker('container', 'inspect', '-f', fmt, *ids).splitlines()
    used, running, mounts, refs = set(), {}, set(), set()
    for line in containers:
        image_id, ref, live, sources, started, health = json.loads(line)
        used.add(image_id)
        refs.add(ref)
        mounts.update(Path(m['Source']) for m in sources if m.get('Source'))
        name = ref.split(':')[0]
        if live and name in WEB:
            running.setdefault(name, []).append((image_id, started, ref, health))
    healthy = {}
    for name, instances in running.items():
        if len(instances) == 1:
            key, started, ref, health = instances[0]
            if health == 'healthy' and (SHA.fullmatch(ref) or ref == name + ':latest'):
                healthy[name] = (key, started)
    active = {k: v[0] for k, v in healthy.items()}
    ids = sorted(set(docker('image', 'ls', '-q', '--no-trunc').split()))
    if not ids:
        raise RuntimeError('Пустой список образов')
    fmt = '[{{json .Id}},{{json .RepoTags}},{{json .Created}},{{json .Metadata.LastTagTime}}]'
    rows = []
    for line in docker('image', 'inspect', '-f', fmt, *ids).splitlines():
        image_id, tags, created, tagged = json.loads(line)
        if refs.intersection(tags or []):
            used.add(image_id)
        rows.append(dict(Id=image_id, RepoTags=tags,
                         Created=datetime.fromisoformat(created).timestamp(),
                         Tagged=datetime.fromisoformat(tagged).timestamp()
                         if tagged and not tagged.startswith('0001-') else None))
    now = int(time.time())
    history = json.loads(HISTORY.read_text()) if HISTORY.exists() else {}
    observe(history, healthy, used, now)
    plan = candidates(rows, active, used, now - WEEK, history)
    if record:
        with tempfile.NamedTemporaryFile(mode='w', dir=HISTORY.parent, delete=False) as out:
            json.dump(history, out, sort_keys=True)
            out.flush()
            os.fsync(out.fileno())
        os.replace(out.name, HISTORY)
    return plan, mounts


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
    if busy():
        print('skip=build')
        return
    images, mounts = inventory(record=apply)
    print(f'review-only={images}')
    if apply and before >= TARGET:
        notify(before, before)
        print('skip=above-target')
        return
    browsers = browser_plan(mounts)
    print(f'browsers={[str(p.relative_to(CACHE)) for p in browsers]}')
    if not apply:
        return
    # Сначала старый кэш. Свежие слои нужны для быстрых повторных сборок.
    for age in (24, 0):
        if available() >= TARGET or busy():
            break
        if age == 0 and available() >= CRITICAL:
            break
        options = ['--filter', 'until=24h'] if age else []
        print('builder', age, docker('builder', 'prune', '--all', '--force', *options).splitlines()[-1:])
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
    notify(before, after)


def main():
    import fcntl
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--apply', action='store_true')
    modes.add_argument('--observe', action='store_true', help='Только запись истории и отчёт')
    opts = parser.parse_args()
    os.umask(0o077)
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
        if opts.observe:
            if busy():
                print('skip=build')
                return
            print('review-only', inventory(record=True)[0])
            return
        run(opts.apply)


if __name__ == '__main__':
    main()
