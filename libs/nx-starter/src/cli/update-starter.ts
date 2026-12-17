#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import release from '../compatibility/compatibility.json' with { type: 'json' }

const plugin = '@letar/nx'
const versionPattern = /^\d+\.\d+\.\d+$/
const compare = new Intl.Collator('en', { numeric: true }).compare
const planPath = 'migrations.json'
const updatePlanPath = '.nx/letar-starter-migrations.json'
const lockPath = '.nx/letar-update-starter.lock'
const usage = 'Использование: bun run update-starter [версия]'

function readJson<T>(path: string) {
  return JSON.parse(readFileSync(path, 'utf8')) as T
}

function print(message: string) {
  process.stdout.write(message + '\n')
}

function bun(...args: string[]) {
  execFileSync('bun', args, { stdio: 'inherit' })
}

function nx(...args: string[]) {
  execFileSync('bun', ['run', 'nx', ...args], {
    stdio: 'inherit',
    env: { ...process.env, NX_MIGRATE_USE_LOCAL: 'true' },
  })
}

function workspacePackage() {
  return readJson<{ scripts?: Record<string, string>; devDependencies?: Record<string, string> }>('package.json')
}

function latestVersion() {
  const raw = execFileSync('bun', ['info', `${plugin}@latest`, 'version', '--json'], { encoding: 'utf8' })
  const version: unknown = JSON.parse(raw)
  if (typeof version !== 'string' || !versionPattern.test(version)) {
    throw new Error('Не удалось определить версию Starter в канале latest.')
  }
  return version
}

function writeUpgradePlan(from: string, target: string) {
  const previous = existsSync(planPath) ? readFileSync(planPath) : undefined
  try {
    nx('migrate', `${plugin}@${target}`, `--from=${plugin}@${from}`, '--no-interactive')
    const { migrations } = readJson<{ migrations?: { package: string; version: string }[] }>(planPath)
    if (!migrations?.some((step) => step.package === plugin && step.version === target)) {
      throw new Error(`Nx не сформировал план миграции Starter для ${target}.`)
    }
    writeFileSync(updatePlanPath, readFileSync(planPath))
  } finally {
    if (previous) { writeFileSync(planPath, previous) }
    else { rmSync(planPath, { force: true }) }
  }
}

function applyUpgrade(from: string, target: string) {
  if (!release.upgrade.from.some(({ version }) => version === from)) {
    throw new Error(`Переход ${from} → ${target} не поддерживается. Сверь исходные версии в compatibility.json.`)
  }
  mkdirSync('.nx', { recursive: true })
  try {
    closeSync(openSync(lockPath, 'wx'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') { throw error }
    throw new Error(
      `Обновление уже запущено. Если предыдущий процесс завершился аварийно, проверь его и убери ${lockPath}.`,
      { cause: error },
    )
  }
  try {
    print(`Обновление Letar Starter ${from} → ${target}.`)
    writeUpgradePlan(from, target)
    bun('install')
    nx('g', `${plugin}:upgrade-plan`, '--no-interactive')
    nx('migrate', `--run-migrations=${updatePlanPath}`, '--agentic=false', '--create-commits=false', '--skip-install')
    bun('install')
    if (workspacePackage().scripts?.generate) { bun('run', 'generate') }
    bun('run', 'check')
    nx('g', `${plugin}:upgrade-finalize`, '--checks-passed', '--no-interactive')
    print(`Starter обновлён до ${target}. Проверь diff и сохрани изменения в Git.`)
  } finally {
    rmSync(lockPath, { force: true })
  }
}

function updateStarter(requested?: string) {
  if (!existsSync('.letar/starter.json')) {
    throw new Error('Запусти обновление из корня проекта Letar Starter.')
  }
  const { starterVersion: from, pluginVersion, pluginPackage, schemaVersion } = readJson<{
    starterVersion: string
    pluginVersion: string
    pluginPackage: string
    schemaVersion: number
  }>('.letar/starter.json')
  if (schemaVersion !== 1 || pluginPackage !== plugin || from !== pluginVersion || !versionPattern.test(from)) {
    throw new Error('Не удалось определить исходную версию из .letar/starter.json.')
  }

  const declared = workspacePackage().devDependencies?.[plugin]
  const pending = declared && versionPattern.test(declared) && compare(declared, from) > 0 ? declared : undefined
  const target = requested ?? pending ?? latestVersion()
  if (pending && pending !== target) {
    throw new Error(
      `В package.json уже начато обновление до ${pending}. Заверши его командой \`bun run update-starter ${pending}\`.`,
    )
  }
  if (compare(target, from) <= 0) {
    print(`Уже установлен Letar Starter ${from}. Целевая версия ${target}.`)
    return
  }
  if (target !== release.pluginVersion) {
    bun('x', '--package', `${plugin}@${target}`, 'letar-update-starter', target)
    return
  }
  applyUpgrade(from, target)
}

const [requested, ...extra] = process.argv.slice(2)
try {
  if (requested === '--help' && !extra.length) { print(usage) }
  else {
    if (extra.length || (requested !== undefined && !versionPattern.test(requested))) { throw new Error(usage) }
    updateStarter(requested)
  }
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 1
}
