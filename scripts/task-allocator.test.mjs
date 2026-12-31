import { Database } from 'bun:sqlite'
import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { audit, backup, restore } from '../infra/task-allocator/ops.mjs'
import { migrate, serveAllocator } from './task-allocator.mjs'
import { collectInventory } from './task-inventory.mjs'

const queues = [{ project: 'letar', prefix: 'LT', high: 7 }]

test('по умолчанию выдача закрыта даже для ключа записи', async () => {
  const db = new Database(':memory:')
  migrate(db, queues)
  const writer = randomUUID()
  const verifier = randomUUID()
  const server = serveAllocator(db, writer, 0, { verifier })
  const post = (key) =>
    fetch(new URL('/v1/reserve', server.url), {
      method: 'POST',
      headers: { authorization: 'Bearer ' + key },
      body: JSON.stringify({
        project: 'letar',
        prefix: 'LT',
        key: 'a'.repeat(64),
        fingerprint: 'b'.repeat(64),
        observed: 7,
      }),
    })
  try {
    expect((await fetch(new URL('/healthz', server.url))).status).toBe(401)
    const health = await fetch(new URL('/healthz', server.url), { headers: { authorization: 'Bearer ' + verifier } })
    expect(await health.json()).toEqual({ ok: true, writes: false })
    expect((await post(verifier)).status).toBe(403)
    expect((await post(writer)).status).toBe(503)
    expect(db.query('SELECT high FROM queues').get().high).toBe(7)
    expect(db.query('SELECT count(*) AS n FROM reservations').get().n).toBe(0)
    expect(() => serveAllocator(db, writer, 0, { verifier: writer })).toThrow()
  } finally {
    server.stop(true)
    db.close()
  }
})

test('копия восстанавливается только по проверенному отпечатку в новый каталог', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lt573-backup-'))
  const source = join(dir, 'registry.sqlite')
  const db = new Database(source)
  try {
    migrate(db, queues)
    const copy = join(dir, 'backup')
    const restored = join(dir, 'restored')
    const initial = audit(source)
    expect(backup(source, copy)).toEqual(initial)
    expect(() => restore(copy, restored, 'wrong')).toThrow()
    expect(restore(copy, restored, initial.digest)).toEqual(initial)
    expect(() => restore(copy, restored, initial.digest)).toThrow()
  } finally {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('снимок включает удалённую карточку, архив и незакоммиченный файл соседнего worktree', () => {
  const root = mkdtempSync(join(tmpdir(), 'lt573-inventory-'))
  const db = new Database(':memory:')
  try {
    migrate(db, queues)
    mkdirSync(join(root, 'tasks'))
    writeFileSync(join(root, 'tasks/tasks.json'), JSON.stringify({ project: 'letar', prefix: 'LT' }))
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
  } finally {
    db.close()
    rmSync(root, { recursive: true, force: true })
  }
}, 20000)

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
  expect(service.volumes.find((v) => v.target === '/data').read_only).toBe(true)
  expect(service.healthcheck.test.at(-1)).toContain('health.writes !== false')
  expect(service.labels['traefik.http.routers.task-allocator.entrypoints']).toBe('websecure')
  expect(service.labels['traefik.http.routers.task-allocator.tls']).toBe('true')
  expect(service.labels['traefik.http.routers.task-allocator.middlewares']).toBe('task-peers,task-rate,task-size')
})
