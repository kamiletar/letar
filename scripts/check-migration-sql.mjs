#!/usr/bin/env bun
// Предупреждения для SQL из диапазона коммитов. Подбор правил зафиксирован в LT-208.

import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

const MIGRATION = /^(apps|libs)\/[^/]+\/prisma\/migrations\/[^/]+\/migration\.sql$/
const RULES = new Set([
  'adding-not-nullable-field',
  'ban-drop-column',
  'ban-drop-not-null',
  'ban-drop-table',
  'ban-drop-type',
  'changing-column-type',
  'dropping-foreign-key-constraint',
  'renaming-column',
  'require-concurrent-index-deletion',
])
const SQUAWK_URL = 'https://github.com/sbdchd/squawk/releases/download/v2.77.0/squawk-linux-musl-x64'
const SQUAWK_SHA = '791241f1555455a3685e1eceb3c760e35c2410e48f5911321292fa06829657fd'

async function loadPinnedSquawk(dir) {
  if (process.platform !== 'linux' || process.arch !== 'x64') { throw Error('Требуется Linux x64') }
  const response = await fetch(SQUAWK_URL, { signal: AbortSignal.timeout(30_000) })
  if (!response.ok) { throw Error('Скачивание не удалось') }
  const binary = Buffer.from(await response.arrayBuffer())
  if (createHash('sha256').update(binary).digest('hex') !== SQUAWK_SHA) { throw Error('Дайджест не совпал') }
  const path = join(dir, 'squawk')
  writeFileSync(path, binary, { mode: 0o700 })
  return [path]
}

function inspect(command, config, path, input) {
  const result = spawnSync(command[0], [
    ...command.slice(1),
    '--config',
    config,
    '--reporter',
    'json',
    '--stdin-filepath',
    path,
  ], { input, encoding: 'utf8', timeout: 15_000, maxBuffer: 8 * 1024 * 1024 })
  const failed = { unavailable: { path, reason: 'сбой Squawk' } }
  if (result.error || result.signal || ![0, 1].includes(result.status)) { return failed }

  let issues
  try {
    issues = JSON.parse(result.stdout)
  } catch {
    return failed
  }
  if (!Array.isArray(issues) || (result.status === 1 && issues.length === 0)) { return failed }
  if (
    issues.some((issue) =>
      !issue || !['Warning', 'Error'].includes(issue.level)
      || typeof issue.rule_name !== 'string' || !Number.isInteger(issue.line) || issue.line < 0
    )
  ) { return failed }
  const parseError = issues.find((issue) => issue.rule_name === 'syntax-error')
  if (parseError) { return { unavailable: { path, line: parseError.line + 1, reason: 'ошибка разбора SQL' } } }
  if (issues.some((issue) => issue.level === 'Error')) { return failed }
  return {
    risks: issues.filter((issue) => RULES.has(issue.rule_name))
      .map((issue) => ({ path, line: issue.line + 1, rule: issue.rule_name })),
  }
}

export async function checkMigrationSql({ base, head, cwd = process.cwd(), loadSquawk = loadPinnedSquawk }) {
  const report = { checked: 0, skipped: 0, risks: [], unavailable: [] }
  function git(...args) {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 16 * 1024 * 1024,
      timeout: 20_000,
    })
  }

  let changed
  try {
    const sha = /^[0-9a-f]{7,64}$/i
    if (!sha.test(base ?? '') || !sha.test(head ?? '')) { throw Error('Нужны два SHA') }
    changed = git('diff', '-z', '--name-only', '--diff-filter=AMR', '-M', base, head, '--')
      .split('\0').filter((path) => MIGRATION.test(path))
  } catch {
    report.unavailable.push({ reason: 'недоступен диапазон Git' })
    return report
  }

  const migrations = []
  const providers = new Map()
  for (const path of changed) {
    const dir = path.split('/').slice(0, 4).join('/')
    if (!providers.has(dir)) {
      let provider
      try {
        const lock = git('show', head + ':' + dir + '/migration_lock.toml')
        provider = /^[ \t]*provider[ \t]*=[ \t]*"([^"]+)"/m.exec(lock)?.[1]
      } catch {
        // Без сведений о провайдере SQL не классифицируем по косвенным признакам.
      }
      providers.set(dir, provider)
    }

    const provider = providers.get(dir)
    if (provider === 'postgresql') { migrations.push(path) }
    else if (provider) { report.skipped++ }
    else { report.unavailable.push({ path, reason: 'провайдер миграций недоступен' }) }
  }
  if (!migrations.length) { return report }

  const dir = mkdtempSync(join(tmpdir(), 'letar-migration-sql-'))
  try {
    let command
    try {
      command = await loadSquawk(dir)
    } catch {
      report.unavailable.push({ reason: 'не удалось подготовить проверенный выпуск Squawk' })
      return report
    }
    const config = join(dir, 'squawk.toml')
    writeFileSync(config, '')

    for (const path of migrations) {
      let sql
      try {
        sql = git('show', head + ':' + path)
      } catch {
        report.unavailable.push({ path, reason: 'миграция недоступна в head' })
        continue
      }
      const result = inspect(command, config, path, sql)
      if (result.unavailable) { report.unavailable.push(result.unavailable) }
      else {
        report.checked++
        report.risks.push(...result.risks)
      }
    }
    return report
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: { base: { type: 'string' }, head: { type: 'string' } },
  })
  const { checked, skipped, risks, unavailable } = await checkMigrationSql(values)
  for (const { path, line, rule } of risks) {
    console.warn('⚠ Squawk: ' + JSON.stringify(path) + ':' + line + ' — ' + rule)
  }
  for (const { path, line, reason } of unavailable) {
    const position = path ? ' ' + JSON.stringify(path) + (line ? ':' + line : '') : ''
    console.warn('⚠ Не удалось проверить' + position + ' — ' + reason)
  }
  if (!checked && !unavailable.length) { console.log('Изменённых PostgreSQL-миграций нет.') }
  else if (!risks.length && !unavailable.length) { console.log('Проверено без предупреждений: ' + checked) }
  else {console.log(
      'Проверено: ' + checked + ', предупреждений: ' + risks.length + ', без результата: ' + unavailable.length,
    )}
  if (skipped) { console.log('Пропущено миграций других провайдеров: ' + skipped) }
  if (unavailable.length) { process.exitCode = 2 }
}
