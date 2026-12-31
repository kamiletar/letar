#!/usr/bin/env bun
// Локальная репетиция. Не принимает URL, токены или путь к реальной базе.
import { Database } from 'bun:sqlite'
import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { serveAllocator } from '../../scripts/task-allocator.mjs'
import { audit, backup, restore } from './ops.mjs'

const repo = resolve(import.meta.dir, '../..')
const snapshots = process.argv.slice(2).map((p) => resolve(p))
if (!snapshots.length) { throw new Error('Нужен хотя бы один снимок') }
const base = join(repo, '.claude/artifacts')
mkdirSync(base, { recursive: true })
const work = mkdtempSync(join(base, 'lt573-'))
console.log(work)
const live = join(work, 'registry.sqlite')
const token = randomUUID()

async function invoke(args, env = {}) {
  const child = Bun.spawn([process.execPath, '--no-env-file', ...args], {
    cwd: repo,
    env: { ...process.env, LETAR_TASK_TOKEN: token, LETAR_TASK_URL: '', ...env },
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [code, out, err] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  assert.equal(code, 0, err)
  return out.trim().split(' ')[0]
}

async function exercise(file, run) {
  const db = new Database(file, { readwrite: true, create: false })
  const server = serveAllocator(db, token)
  try {
    return await run(async ({ prefix, project }, agent) => {
      const root = join(work, prefix, agent)
      mkdirSync(join(root, 'tasks'), { recursive: true })
      writeFileSync(join(root, 'tasks/tasks.json'), JSON.stringify({ prefix, project }))
      const cli = agent === 'a' ? 'scripts/tasks.mjs' : 'tools/tasks-cli/index.mjs'
      return invoke([cli, 'new', project, 'Проба', '--root', root, '--request-id', agent], {
        LETAR_TASK_URL: server.url.href,
      })
    })
  } finally {
    server.stop(true)
    db.close()
  }
}

await invoke(['scripts/task-allocator.mjs', 'seed', live, ...snapshots])
const initial = audit(live)
const active = initial.queues.filter((q) => q.project)
assert.ok(active.length)
const assigned = new Map()
await exercise(live, async (issue) => {
  for (const q of active) {
    const pair = await Promise.all(['a', 'b'].map((agent) => issue(q, agent)))
    assert.deepEqual([...pair].sort(), [1, 2].map((n) => q.prefix + '-' + String(q.high + n).padStart(3, '0')).sort())
    assigned.set(q.prefix, pair)
  }
})
const snapshot = join(work, 'backup')
const copy = join(work, 'restored')
const saved = backup(live, snapshot)
assert.equal(saved.reservations, active.length * 2)
assert.deepEqual(restore(snapshot, copy, saved.digest), saved)
const restored = join(copy, 'registry.sqlite')
await invoke(['scripts/task-allocator.mjs', 'seed', restored, ...snapshots.reverse()])
await exercise(restored, async (issue) => {
  for (const q of active) {
    assert.equal(await issue(q, 'a'), assigned.get(q.prefix)[0])
  }
})
assert.deepEqual(audit(restored), saved)
const report = {
  initial,
  assigned: Object.fromEntries(assigned),
  restored: saved.digest,
  reservations: saved.reservations,
  replays: active.length,
}
writeFileSync(join(work, 'report.json'), JSON.stringify(report, null, 2))
console.log('Уникальных выдач:', saved.reservations, 'повторов после восстановления:', active.length)
