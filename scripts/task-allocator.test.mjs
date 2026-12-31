import { Database } from 'bun:sqlite'
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { migrate, serveAllocator } from './task-allocator.mjs'
import { collectInventory } from './task-inventory.mjs'

let root, token, db, server
const script = join(import.meta.dirname, 'tasks.mjs')

function workspace(dir, prefix = 'LT') {
  mkdirSync(join(dir, 'tasks'), { recursive: true })
  writeFileSync(join(dir, 'tasks/tasks.json'), JSON.stringify({ project: 'letar', prefix }))
  return dir
}

beforeEach(() => {
  root = workspace(mkdtempSync(join(tmpdir(), 'allocator-')))
  token = randomUUID()
  db = new Database(join(root, 'test.sqlite'))
  migrate(db, [{ prefix: 'LT', project: 'letar', high: 7 }])
  server = serveAllocator(db, token)
})

afterEach(() => {
  server.stop(true)
  db.close()
  rmSync(root, { recursive: true, force: true })
})

async function cli(args, dir = root, env = {}) {
  const child = Bun.spawn([process.execPath, script, ...args, '--root', dir], {
    cwd: dir,
    env: { ...process.env, LETAR_TASK_URL: server.url.href, LETAR_TASK_TOKEN: token, ...env },
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [code, out, err] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  return { code, out, err }
}

const create = (
  key,
  title = 'Пометка «без НДС»',
) => ['new', 'letar', title, '--size', 'S', '--status', 'ready', '--request-id', key]

test('разные рабочие копии и параллельные повторы через CLI', async () => {
  const dirs = [root, workspace(join(root, 'other'))]
  const jobs = Array.from({ length: 10 }, (_, i) => cli(create('agent-' + i), dirs[i % 2]))
  const rows = await Promise.all(jobs)
  for (const row of rows) { expect(row.code, row.err).toBe(0) }
  expect(new Set(rows.map((row) => row.out.split(' ')[0])).size).toBe(10)
  const retries = await Promise.all(Array.from({ length: 5 }, () => cli(create('retry'))))
  for (const row of retries) {
    expect(row.code, row.err).toBe(0)
    expect(row.out).toContain('LT-018')
  }
  const file = join(root, 'tasks/LT-018-pometka-bez-nds.md')
  const text = readFileSync(file, 'utf8')
  expect(text).toContain('## Журнал')
  writeFileSync(file, text + 'Правки команды\n')
  expect((await cli(create('retry'))).code).toBe(0)
  expect(readFileSync(file, 'utf8')).toContain('Правки команды')
  expect((await cli(create('retry', 'Иная задача'))).err).toContain('409')
}, 30000)

test('отмена и повтор после перезапуска сохраняют номер и архив', async () => {
  expect((await cli(create('first'))).out).toContain('LT-008')
  expect((await cli(['done', 'LT-008', '--dropped', '--summary', 'Снято'])).code).toBe(0)
  server.stop(true)
  db.close()
  db = new Database(join(root, 'test.sqlite'))
  migrate(db, [{ prefix: 'LT', project: 'letar', high: 2 }])
  server = serveAllocator(db, token)
  expect((await cli(create('first'))).out.replaceAll('\\', '/')).toContain('tasks/done/')
  expect((await cli(create('second'))).out).toContain('LT-009')
  expect((await cli(['check'])).code).toBe(0)
}, 15000)

test('неверные префиксы, чужая очередь и неверный токен не расходуют номер', async () => {
  expect((await cli(create('bad'), workspace(root, 'x1'))).code).toBe(1)
  expect((await cli(create('bad'), workspace(root, 'AB'))).err).toContain('409')
  expect((await cli(create('bad'), workspace(root), { LETAR_TASK_TOKEN: randomUUID() })).err).toContain('401')
  const invalid = await fetch(new URL('/v1/reserve', server.url), {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token },
    body: JSON.stringify({
      prefix: 'x1',
      project: 'letar',
      observed: 0,
      key: 'a'.repeat(64),
      fingerprint: 'b'.repeat(64),
    }),
  })
  expect(invalid.status).toBe(400)
  expect(db.query('SELECT high FROM queues').get().high).toBe(7)
  server.stop(true)
  expect((await cli(create('offline'))).code).toBe(1)
  expect(readdirSync(join(root, 'tasks'))).toEqual(['tasks.json'])
}, 15000)

test('снимок включает удалённую карточку, архив и незакоммиченный файл соседнего worktree', () => {
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe' })
  git('init', '-q')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  const old = join(root, 'tasks/LT-051-old.md')
  writeFileSync(old, '')
  git('add', 'tasks')
  git('commit', '-qm', 'start')
  git('rm', 'tasks/LT-051-old.md')
  git('commit', '-qm', 'removed')
  const other = join(root, 'other')
  git('worktree', 'add', '--detach', other)
  expect(collectInventory(root)[0].high).toBe(51)
  mkdirSync(join(root, 'tasks/done/2026-12'), { recursive: true })
  writeFileSync(join(root, 'tasks/done/2026-12/LT-077-old.md'), '')
  expect(collectInventory(root)[0].high).toBe(77)
  writeFileSync(join(other, 'tasks/LT-098-new.md'), '')
  const rows = collectInventory(root)
  expect(rows).toEqual([{ prefix: 'LT', project: 'letar', high: 98 }])
  expect(() => migrate(db, [...rows, { prefix: 'LT', project: 'different', high: 120 }])).toThrow()
  expect(db.query('SELECT high FROM queues').get().high).toBe(7)
}, 20000)

test('повтор после потери ответа и проверка перехода со старой ветки', async () => {
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe' })
  git('init', '-q')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  git('add', 'tasks')
  git('commit', '-qm', 'base')
  const base = git('rev-parse', 'HEAD').toString().trim()
  const proxy = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(req) {
      const response = await fetch(new URL('/v1/reserve', server.url), {
        method: 'POST',
        headers: { authorization: 'Bearer ' + token },
        body: await req.text(),
      })
      await response.text()
      return new Response(null, { status: 503 })
    },
  })
  try {
    expect((await cli(create('lost'), root, { LETAR_TASK_URL: proxy.url.href })).code).toBe(1)
    expect(readdirSync(join(root, 'tasks'))).toEqual(['tasks.json'])
    expect(db.query('SELECT high FROM queues').get().high).toBe(8)
    expect((await cli(create('lost'))).out).toContain('LT-008')
    git('add', 'tasks')
    git('commit', '-qm', 'allocated')
    expect((await cli(['verify-ids', base])).out).toContain('номеров: 1')
    const file = join(root, 'tasks/LT-008-pometka-bez-nds.md')
    writeFileSync(join(root, 'tasks/LT-009-copy.md'), readFileSync(file, 'utf8').replace('LT-008', 'LT-009'))
    git('add', 'tasks')
    git('commit', '-qm', 'copied')
    expect((await cli(['verify-ids', base])).err).toContain('409')
    expect(db.query('SELECT high FROM queues').get().high).toBe(8)
    const stable = git('rev-parse', 'HEAD').toString().trim()
    git('mv', 'tasks/LT-008-pometka-bez-nds.md', 'tasks/LT-008-unrelated.md')
    git('commit', '-qm', 'replacement')
    expect((await cli(['verify-ids', stable])).code).toBe(1)
  } finally {
    proxy.stop(true)
  }
}, 15000)

test('проверка перехода доверяет привязке очереди только из базового дерева', async () => {
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe' })
  git('init', '-q')
  const commit = () => {
    git('add', '--', 'tasks', 'apps')
    git(
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-qm',
      'test',
    )
    return git('rev-parse', 'HEAD').toString().trim()
  }
  mkdirSync(join(root, 'apps'))
  const base = commit()
  const config = join(root, 'tasks/tasks.json')
  writeFileSync(config, JSON.stringify({ project: 'other', prefix: 'LT' }))
  const changed = commit()
  expect((await cli(['verify-ids', base, changed])).code).toBe(1)
  workspace(root)
  mkdirSync(join(root, 'apps/new/tasks'), { recursive: true })
  writeFileSync(join(root, 'apps/new/tasks/tasks.json'), JSON.stringify({ project: 'new', prefix: 'NEW' }))
  const added = commit()
  expect((await cli(['verify-ids', base, added])).code).toBe(1)
  git('mv', 'apps/new/tasks/tasks.json', 'apps/new/config.json')
  const removed = commit()
  expect((await cli(['verify-ids', added, removed])).code).toBe(1)
  expect((await cli(['verify-ids', base, removed])).code).toBe(0)
  mkdirSync(join(root, 'tasks/done'))
  writeFileSync(join(root, 'tasks/done/README.md'), '---\nid: LT-008\n---\n')
  const nested = commit()
  expect((await cli(['verify-ids', base, nested])).code).toBe(1)
  expect(db.query('SELECT high FROM queues').get().high).toBe(7)
}, 15000)

test('выдача из двух подключений к одному файлу, диапазоны разделены по префиксам', async () => {
  const other = new Database(join(root, 'test.sqlite'))
  migrate(other, [{ prefix: 'ABC', project: 'app', high: 40 }])
  other.close()
  const peer = Bun.spawn([
    process.execPath,
    join(import.meta.dirname, 'task-allocator.mjs'),
    'serve',
    join(root, 'test.sqlite'),
  ], {
    env: { ...process.env, LETAR_TASK_TOKEN: token, LETAR_TASK_PORT: '0' },
    stdout: 'pipe',
    stderr: 'inherit',
  })
  try {
    const { value } = await peer.stdout.getReader().read()
    const address = new TextDecoder().decode(value).trim()
    expect(address).toMatch(/^http:\/\/127\.0\.0\.1:/)
    const requests = Array.from(
      { length: 12 },
      (_, i) => cli(create('parallel-' + i), root, { LETAR_TASK_URL: i % 2 ? address : server.url.href }),
    )
    const rows = await Promise.all(requests)
    expect(rows.every((row) => row.code === 0)).toBe(true)
    expect(new Set(rows.map((row) => row.out)).size).toBe(12)
    const dir = join(root, 'apps/app/tasks')
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'tasks.json'), JSON.stringify({ prefix: 'ABC', project: 'app' }))
    expect((await cli(['new', 'app', 'Задача', '--request-id', 'parallel-1'])).out).toContain('ABC-041')
  } finally {
    peer.kill()
    await peer.exited
  }
}, 15000)

test('граница старой базы ниже архива блокирует новую выдачу до повторной миграции', async () => {
  const dir = join(root, 'tasks/done/2026-12')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'LT-099-old.md'), '---\nid: LT-099\nstatus: dropped\n---\n')
  expect((await cli(create('migration'))).err).toContain('409')
  expect(db.query('SELECT high FROM queues').get().high).toBe(7)
  migrate(db, [{ prefix: 'LT', project: 'letar', high: 99 }])
  expect((await cli(create('migration'))).out).toContain('LT-100')
})

test('проверяющий не выдаёт, заслонка останавливает только запись, health требует ключ', async () => {
  const verifier = randomUUID()
  let writes = false
  const target = serveAllocator(db, token, 0, { verifier, writable: () => writes })
  const env = { LETAR_TASK_URL: target.url.href }
  const health = (key) => fetch(new URL('/healthz', target.url), { headers: { authorization: 'Bearer ' + key } })
  try {
    expect((await health('bad')).status).toBe(401)
    expect(await (await health(verifier)).json()).toEqual({ ok: true, writes: false })
    expect((await cli(create('blocked'), root, env)).err).toContain('503')
    writes = true
    expect((await cli(create('blocked'), root, { ...env, LETAR_TASK_TOKEN: verifier })).err).toContain('403')
    expect((await cli(create('issued'), root, env)).out).toContain('LT-008')
    writes = false
    const proof = db.query('SELECT prefix, key, number FROM reservations').get()
    const check = await fetch(new URL('/v1/verify', target.url), {
      method: 'POST',
      headers: { authorization: 'Bearer ' + verifier },
      body: JSON.stringify({ ...proof, project: 'letar' }),
    })
    expect(check.status).toBe(200)
    expect(() => serveAllocator(db, token, 0, { verifier: token })).toThrow()
  } finally {
    target.stop(true)
  }
})

test('копия содержит выданный номер без карточки, отклоняет старый отпечаток и перезапись', async () => {
  const { backup, restore, audit } = await import('../infra/task-allocator/ops.mjs')
  const live = join(root, 'test.sqlite')
  const snapshot = join(root, 'snapshot')
  const copy = join(root, 'copy')
  const previous = audit(live).digest
  expect((await cli(create('keep'))).code).toBe(0)
  const report = backup(live, snapshot)
  expect(report.reservations).toBe(1)
  expect(() => backup(live, snapshot)).toThrow()
  expect(() => restore(snapshot, copy, previous)).toThrow()
  expect(restore(snapshot, copy, report.digest)).toEqual(report)
  const restored = new Database(join(copy, 'registry.sqlite'))
  const target = serveAllocator(restored, token)
  try {
    const other = workspace(join(root, 'another'))
    const env = { LETAR_TASK_URL: target.url.href }
    expect((await cli(create('keep'), other, env)).out).toContain('LT-008')
    expect((await cli(create('next'), other, env)).out).toContain('LT-009')
    expect(() => restore(snapshot, copy, report.digest)).toThrow()
    restored.exec('UPDATE queues SET high=7')
    expect(() => audit(join(copy, 'registry.sqlite'))).toThrow()
  } finally {
    target.stop(true)
    restored.close()
  }
})

test('конфигурация s2 требует секреты и изолирует управление выдачей', async () => {
  const { parse } = await import('yaml')
  const file = join(import.meta.dir, '../infra/task-allocator/docker-compose.s2.yml')
  const config = parse(readFileSync(file, 'utf8'))
  const service = config.services.allocator
  expect(service.ports).toBeUndefined()
  expect(service.read_only).toBe(true)
  expect(service.networks).toEqual(['kami-network'])
  expect(service.environment.LETAR_TASK_CONTAINER).toBe('1')
  for (const name of ['LETAR_TASK_TOKEN', 'LETAR_TASK_VERIFY_TOKEN']) {
    expect(service.environment[name]).toBe('$' + '{' + name + ':?required}')
  }
  expect(service.volumes.every((v) => v.bind.create_host_path === false)).toBe(true)
  expect(service.volumes.find((v) => v.target === '/control').read_only).toBe(true)
  expect(service.labels['traefik.http.routers.task-allocator.entrypoints']).toBe('websecure')
  expect(service.labels['traefik.http.routers.task-allocator.tls']).toBe('true')
  expect(service.labels['traefik.http.routers.task-allocator.middlewares']).toBe('task-peers,task-rate,task-size')
})
