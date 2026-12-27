import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { checkMigrationSql } from './check-migration-sql.mjs'

const prefix = 'apps/demo/prisma/migrations/'
const lock = prefix + 'migration_lock.toml'
const migration = prefix + 'migration with spaces/migration.sql'

async function withRepo(check) {
  const cwd = mkdtempSync(join(tmpdir(), 'letar-squawk-'))
  function git(...args) {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  }
  function put(name, text) {
    const path = join(cwd, name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
  }
  function commit() {
    git('add', '--all')
    git(
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.invalid',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=.disabled-hooks',
      'commit',
      '-qm',
      'snapshot',
    )
    return git('rev-parse', 'HEAD')
  }
  try {
    git('init', '-q')
    put(lock, 'provider = "postgresql"\n')
    const bin = join(cwd, 'stand-in.mjs')
    put(
      'stand-in.mjs',
      [
        'const input = await Bun.stdin.text()',
        'if (input.includes("crash")) { console.error(input); process.exit(5) }',
        'const issue = input.includes("invalid") ? { level: "Error", rule_name: "syntax-error", line: 0 }'
        + ' : input.includes("DROP COLUMN") ? { level: "Warning", rule_name: "ban-drop-column", line: 1 } : null',
        'console.log(JSON.stringify(issue ? [issue] : []))',
        'process.exitCode = issue ? 1 : 0',
      ].join('\n'),
    )
    await check({ cwd, put, commit, loadSquawk: async () => [process.execPath, bin] })
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}

test('чистый diff и удаления не запускают Squawk', () =>
  withRepo(async ({ cwd, put, commit }) => {
    put(migration, 'SELECT 1;')
    const base = commit()
    rmSync(join(cwd, migration))
    const head = commit()
    for (const to of [base, head]) {
      const report = await checkMigrationSql({
        cwd,
        base,
        head: to,
        loadSquawk: () => {
          throw new Error('Не должен запускаться')
        },
      })
      expect(report).toEqual({ checked: 0, skipped: 0, risks: [], unavailable: [] })
    }
  }))

test('переименование проверяет новый путь с пробелами и показывает предупреждение', () =>
  withRepo(async ({ cwd, put, commit, loadSquawk }) => {
    const previous = prefix + 'before/migration.sql'
    put(previous, 'ALTER TABLE t DROP COLUMN c;')
    const base = commit()
    mkdirSync(dirname(join(cwd, migration)), { recursive: true })
    renameSync(join(cwd, previous), join(cwd, migration))
    const head = commit()
    const report = await checkMigrationSql({ cwd, base, head, loadSquawk })
    expect(report).toEqual({
      checked: 1,
      skipped: 0,
      risks: [{ path: migration, line: 2, rule: 'ban-drop-column' }],
      unavailable: [],
    })
  }))

test('изменение миграции проверяется по содержимому head и может быть чистым', () =>
  withRepo(async ({ cwd, put, commit, loadSquawk }) => {
    put(migration, 'ALTER TABLE t DROP COLUMN c;')
    const base = commit()
    put(migration, 'SELECT 1;')
    const head = commit()
    put(migration, 'crash')
    const report = await checkMigrationSql({ cwd, base, head, loadSquawk })
    expect(report).toEqual({ checked: 1, skipped: 0, risks: [], unavailable: [] })
  }))

test('отличает недоступный диапазон, сбой Squawk и ошибку синтаксиса', () =>
  withRepo(async ({ cwd, put, commit, loadSquawk }) => {
    const base = commit()
    put(migration, 'invalid statement')
    const crashPath = prefix + 'crash/migration.sql'
    put(crashPath, 'crash: это содержимое SQL не должно попадать в отчёт')
    const head = commit()
    const report = await checkMigrationSql({ cwd, base, head, loadSquawk })
    expect(report.checked).toBe(0)
    expect(report.unavailable).toEqual([
      { path: crashPath, reason: 'сбой Squawk' },
      { path: migration, line: 1, reason: 'ошибка разбора SQL' },
    ])
    const missing = await checkMigrationSql({ cwd, base: '0'.repeat(40), head, loadSquawk })
    expect(missing.unavailable).toEqual([{ reason: 'недоступен диапазон Git' }])
  }))

test('пропускает SQLite и отмечает отсутствие сведений о провайдере', () =>
  withRepo(async ({ cwd, put, commit }) => {
    const base = commit()
    put(lock, 'provider = "sqlite"\n')
    put(migration, 'PRAGMA foreign_keys=ON;')
    const unknown = 'libs/other/prisma/migrations/m1/migration.sql'
    put(unknown, 'SELECT 1;')
    const head = commit()
    const report = await checkMigrationSql({
      cwd,
      base,
      head,
      loadSquawk: () => {
        throw new Error('Не должен запускаться')
      },
    })
    expect(report).toEqual({
      checked: 0,
      skipped: 1,
      risks: [],
      unavailable: [{ path: unknown, reason: 'провайдер миграций недоступен' }],
    })
  }))
