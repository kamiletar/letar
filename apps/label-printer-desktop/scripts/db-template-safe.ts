#!/usr/bin/env bun
/** Создаёт SQLite-шаблон для сборки из сгенерированной схемы Prisma. */

import { Database } from 'bun:sqlite'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const appRoot = path.resolve(__dirname, '..')
const resolvePackage = createRequire(import.meta.url).resolve

function main() {
  const resourcesDir = path.join(appRoot, 'resources')
  const migrationsDir = path.join(appRoot, 'src', 'generated', 'migrations')
  const prismaManifest = resolvePackage('prisma/package.json')
  const { bin } = JSON.parse(readFileSync(prismaManifest, 'utf8')) as { bin: { prisma: string } }
  const prismaCli = path.join(path.dirname(prismaManifest), bin.prisma)

  mkdirSync(resourcesDir, { recursive: true })
  const tempDir = mkdtempSync(path.join(resourcesDir, '.template-'))
  const dbPath = path.join(tempDir, 'template.db')
  const sqlPath = path.join(tempDir, 'schema.sql')
  try {
    execFileSync('node', [
      prismaCli,
      'migrate',
      'diff',
      '--from-empty',
      '--to-schema',
      'src/generated/schema.prisma',
      '--script',
      '--output',
      sqlPath,
    ], { cwd: appRoot, stdio: 'inherit' })

    const db = new Database(dbPath)
    try {
      db.exec(readFileSync(sqlPath, 'utf8'))
      // Шаблон уже включает все миграции. При первом запуске их не нужно повторять.
      db.exec(`
        CREATE TABLE IF NOT EXISTS _prisma_migrations (
          id TEXT PRIMARY KEY NOT NULL,
          checksum TEXT NOT NULL,
          finished_at DATETIME,
          migration_name TEXT NOT NULL UNIQUE,
          logs TEXT,
          rolled_back_at DATETIME,
          started_at DATETIME NOT NULL DEFAULT current_timestamp,
          applied_steps_count INTEGER NOT NULL DEFAULT 0
        )
      `)

      // Находим все миграции и записываем их как применённые
      if (existsSync(migrationsDir)) {
        const migrationFolders = readdirSync(migrationsDir, { withFileTypes: true })
          .filter((d) => d.isDirectory() && /^\d{14}_/.test(d.name))
          .map((d) => d.name)
          .sort()

        const insertStmt = db.prepare(`
          INSERT INTO _prisma_migrations (id, checksum, migration_name, started_at, finished_at, applied_steps_count)
          VALUES (?, '', ?, datetime('now'), datetime('now'), 0)
        `)

        for (const migrationName of migrationFolders) {
          insertStmt.run(randomUUID(), migrationName)
          console.log(`  + ${migrationName}`)
        }

        console.log(`Записано ${migrationFolders.length} миграций`)
      } else {
        console.log('Папка миграций не найдена, пропускаем')
      }
    } finally {
      db.close()
    }

    renameSync(dbPath, path.join(resourcesDir, 'template.db'))
    console.log('template.db обновлён успешно!')
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
}

try {
  main()
} catch (error) {
  console.error('Не удалось создать template.db', error)
  process.exitCode = 1
}
