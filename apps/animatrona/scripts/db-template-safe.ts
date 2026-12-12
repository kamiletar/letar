#!/usr/bin/env tsx
/**
 * Создаёт resources/template.db в изолированном каталоге.
 * Запуск: nx run animatrona:db:template
 */

import Database from 'better-sqlite3'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const appRoot = path.resolve(__dirname, '..')
const resolvePackage = createRequire(__filename).resolve

function writeTemplateSchema(sqlPath: string): Promise<void> {
  const prismaManifestPath = resolvePackage('prisma/package.json')
  const { bin } = JSON.parse(readFileSync(prismaManifestPath, 'utf8')) as { bin: { prisma: string } }
  const prismaCli = path.join(path.dirname(prismaManifestPath), bin.prisma)
  const schemaPath = path.join(appRoot, 'renderer', 'src', 'generated', 'schema.prisma')
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [prismaCli, 'migrate', 'diff', '--from-empty', '--to-schema', schemaPath, '--script', '--output', sqlPath],
      { cwd: appRoot, stdio: 'inherit' },
    )

    child.on('close', (code, signal) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`prisma migrate diff завершился с кодом ${code ?? signal}`))
      }
    })
    child.on('error', reject)
  })
}

async function main() {
  const resourcesDir = path.join(appRoot, 'resources')
  const tempDir = mkdtempSync(path.join(resourcesDir, '.template-'))
  const dbPath = path.join(tempDir, 'template.db')
  const sqlPath = path.join(tempDir, 'schema.sql')
  try {
    await writeTemplateSchema(sqlPath)

    const db = new Database(dbPath)
    try {
      db.exec(readFileSync(sqlPath, 'utf8'))
      // Приложение должно видеть, что миграции уже учтены в созданной схеме.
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

      const migrationsDir = path.join(appRoot, 'prisma', 'migrations')
      const migrationFolders = readdirSync(migrationsDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && /^\d{14}_/.test(entry.name))
        .map((entry) => entry.name)
        .sort()

      const insertStmt = db.prepare(`
        INSERT INTO _prisma_migrations (id, checksum, migration_name, started_at, finished_at, applied_steps_count)
        VALUES (?, '', ?, datetime('now'), datetime('now'), 0)
      `)
      for (const migrationName of migrationFolders) {
        insertStmt.run(randomUUID(), migrationName)
      }
      console.log(`Записано миграций: ${migrationFolders.length}`)
    } finally {
      db.close()
    }

    // Готовая БД публикуется переименованием на той же файловой системе.
    renameSync(dbPath, path.join(resourcesDir, 'template.db'))
    console.log('Шаблон template.db обновлён')
  } finally {
    // Здесь находятся только временная БД и её возможные журналы.
    rmSync(tempDir, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
