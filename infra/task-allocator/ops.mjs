#!/usr/bin/env bun
import { Database } from 'bun:sqlite'
import { createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

// Сверяем логическое состояние, включая резервы, у которых никогда не появилось файла.
export function audit(file) {
  const db = new Database(file, { readonly: true })
  try {
    return db.transaction(() => {
      const integrity = db.query('PRAGMA integrity_check').values()
      if (integrity.length !== 1 || integrity[0][0] !== 'ok' || db.query('PRAGMA foreign_key_check').get()) {
        throw new Error('Повреждён реестр')
      }
      const queues = db.query('SELECT prefix, project, high FROM queues ORDER BY prefix').all()
      if (
        !queues.length || db.query(`SELECT 1 FROM reservations r LEFT JOIN queues q USING(prefix)
        WHERE q.project IS NULL OR r.number>q.high OR r.number<1 LIMIT 1`).get()
      ) {
        throw new Error('Нарушены границы реестра')
      }
      const hash = createHash('sha256').update(JSON.stringify(queues))
      let reservations = 0
      for (
        const row of db.query('SELECT prefix, key, fingerprint, number FROM reservations ORDER BY prefix, number')
          .iterate()
      ) {
        hash.update(JSON.stringify(row))
        reservations++
      }
      return { queues, reservations, digest: hash.digest('hex') }
    })()
  } finally {
    db.close()
  }
}

export function backup(file, dir) {
  const before = audit(file)
  const db = new Database(file, { readonly: true })
  const out = join(dir, 'registry.sqlite')
  try {
    mkdirSync(dir, { mode: 0o700 })
    db.query('VACUUM INTO ?').run(out)
  } finally {
    db.close()
  }
  const after = audit(out)
  if (after.digest !== before.digest || audit(file).digest !== before.digest) {
    throw new Error('Реестр изменился, сверить после остановки выдачи')
  }
  return after
}

export function restore(dir, target, digest) {
  const file = join(dir, 'registry.sqlite')
  if (audit(file).digest !== digest) { throw new Error('Отпечаток не подтверждён') }
  const result = backup(file, target)
  if (result.digest !== digest) { throw new Error('Состояние изменилось при восстановлении') }
  return result
}

if (import.meta.main) {
  const [op, source, dest, digest] = process.argv.slice(2)
  const run = { audit, backup, restore }
  if (!Object.hasOwn(run, op) || !source) {
    throw new Error('audit <БД> | backup <БД> <новый каталог> | restore <копия> <новый каталог> <digest>')
  }
  console.log(JSON.stringify(run[op](source, dest, digest)))
}
