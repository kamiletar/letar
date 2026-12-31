#!/usr/bin/env bun
// Единственный владелец счётчиков — сервис на машине с локальным диском.
import { Database } from 'bun:sqlite'
import { timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { z } from 'zod'

const prefix = z.string().regex(/^[A-Z]{2,5}$/)
const project = z.string().min(1).max(128)
const digest = z.string().regex(/^[a-f0-9]{64}$/)
const requestSchema = z.strictObject({
  prefix,
  project,
  key: digest,
  fingerprint: digest,
  observed: z.int().nonnegative(),
})
const proofSchema = z.strictObject({ prefix, project, key: digest, number: z.int().positive() })
const maxId = 2_147_483_647
const inventory = z.array(z.strictObject({
  prefix,
  project: project.nullable(),
  high: z.int().min(0).max(maxId),
})).min(1)

export function migrate(db, rows) {
  const queues = inventory.parse(rows)
  db.transaction(() => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS queues (
        prefix TEXT PRIMARY KEY NOT NULL, project TEXT UNIQUE, high INTEGER NOT NULL CHECK(high >= 0)
      ) STRICT;
      CREATE TABLE IF NOT EXISTS reservations (
        prefix TEXT NOT NULL REFERENCES queues(prefix), key TEXT NOT NULL,
        fingerprint TEXT NOT NULL, number INTEGER NOT NULL CHECK(number > 0),
        PRIMARY KEY(prefix, key), UNIQUE(prefix, number)
      ) STRICT;
    `)
    for (const row of queues) {
      const old = db.query('SELECT project FROM queues WHERE prefix = ?').get(row.prefix)
      if (old?.project && row.project && old.project !== row.project) {
        throw new Error('Разные проекты для ' + row.prefix)
      }
      db.query(`
        INSERT INTO queues(prefix, project, high) VALUES (?, ?, ?)
        ON CONFLICT(prefix) DO UPDATE SET high = max(high, excluded.high),
          project = coalesce(queues.project, excluded.project)
      `).run(row.prefix, row.project, row.high)
    }
  }).immediate()
}

export function serveAllocator(db, token, port = 0, options = {}) {
  const { verifier, writable = () => true, container = false } = options
  if (container || verifier !== undefined) {
    if (!verifier || verifier === token || verifier.length < 32 || /\s/.test(verifier)) {
      throw new Error('Нужен отдельный ключ проверки')
    }
  }
  const viewer = verifier && Buffer.from('Bearer ' + verifier)
  if (!token || token.length < 32 || /\s/.test(token)) { throw new Error('Нужен LETAR_TASK_TOKEN (от 32 символов)') }
  const expected = Buffer.from('Bearer ' + token)
  db.exec('PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON')
  const queue = db.query('SELECT high FROM queues WHERE prefix = ? AND project = ?')
  const prior = db.query('SELECT fingerprint, number FROM reservations WHERE prefix = ? AND key = ?')
  const increment = db.query('UPDATE queues SET high = high + 1 WHERE prefix = ? RETURNING high')
  const save = db.query('INSERT INTO reservations(prefix, key, fingerprint, number) VALUES (?, ?, ?, ?)')
  // Блокировка на запись до чтения ключа. Ответ уходит только после COMMIT.
  const reserve = db.transaction(({ prefix, project, key, fingerprint, observed }) => {
    const current = queue.get(prefix, project)
    if (!current || current.high < observed) { return null }
    const existing = prior.get(prefix, key)
    if (existing) { return existing.fingerprint === fingerprint ? existing.number : null }
    if (current.high >= maxId) { return null }
    const number = increment.get(prefix).high
    save.run(prefix, key, fingerprint, number)
    return number
  })
  return Bun.serve({
    hostname: container ? '0.0.0.0' : '127.0.0.1',
    port,
    maxRequestBodySize: 2048,
    async fetch(req) {
      const start = performance.now()
      const response = await handle(req)
      if (container) {
        console.log(JSON.stringify({ status: response.status, ms: Math.round(performance.now() - start) }))
      }
      return response
    },
    error() {
      if (container) { console.error('{"status":503}') }
      return new Response(null, { status: 503 })
    },
  })
  async function handle(req) {
    const auth = Buffer.from(req.headers.get('authorization') ?? '')
    const writer = auth.length === expected.length && timingSafeEqual(auth, expected)
    if (!writer && !(viewer && auth.length === viewer.length && timingSafeEqual(auth, viewer))) {
      return new Response(null, { status: 401 })
    }
    const path = new URL(req.url).pathname
    if (req.method === 'GET' && path === '/healthz') {
      if (!db.query('SELECT 1 FROM queues WHERE project IS NOT NULL LIMIT 1').get()) {
        return new Response(null, { status: 503 })
      }
      return Response.json({ ok: true, writes: writable() })
    }
    if (req.method === 'POST' && path === '/v1/verify') {
      const proof = proofSchema.safeParse(await req.json().catch(() => null))
      if (!proof.success) { return new Response(null, { status: 400 }) }
      const { prefix, project, number, key } = proof.data
      const valid = queue.get(prefix, project) && prior.get(prefix, key)?.number === number
      return valid ? Response.json(proof.data) : new Response(null, { status: 409 })
    }
    if (req.method !== 'POST' || path !== '/v1/reserve') {
      return new Response(null, { status: 404 })
    }
    if (!writer) { return new Response(null, { status: 403 }) }
    const input = requestSchema.safeParse(await req.json().catch(() => null))
    if (!input.success) { return new Response(null, { status: 400 }) }
    if (!writable()) { return new Response(null, { status: 503 }) }
    const number = reserve.immediate(input.data)
    if (number === null) { return new Response(null, { status: 409 }) }
    return Response.json({ ...input.data, number })
  }
}

if (import.meta.main) {
  const [command, file, ...sources] = process.argv.slice(2)
  if (!file || !['seed', 'serve'].includes(command)) {
    throw new Error('task-allocator.mjs seed <БД> <снимки.json…> | serve <БД>')
  }
  if (command === 'seed') {
    const rows = sources.flatMap((path) => inventory.parse(JSON.parse(readFileSync(path, 'utf8'))))
    const db = new Database(file, { create: true })
    try {
      migrate(db, rows)
      console.log(db.query('SELECT count(*) AS queues FROM queues').get())
    } finally {
      db.close()
    }
  } else {
    const db = new Database(file, { readwrite: true, create: false })
    const container = process.env.LETAR_TASK_CONTAINER === '1'
    const server = serveAllocator(db, process.env.LETAR_TASK_TOKEN, Number(process.env.LETAR_TASK_PORT ?? 8787), {
      container,
      verifier: process.env.LETAR_TASK_VERIFY_TOKEN,
      writable: () => !container || existsSync('/control/writes.enabled'),
    })
    console.log(server.url.href)
  }
}
