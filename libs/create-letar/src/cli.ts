#!/usr/bin/env node
import { createWorkspace } from 'create-nx-workspace'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { parseArgs } from 'node:util'

const plugin = '@letar/nx'
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const { eslint, typescript, bun, bunCompatible } = JSON.parse(
  readFileSync(new URL('./compatibility.json', import.meta.url), 'utf8'),
) as { eslint: string; typescript: string; bun: string; bunCompatible: string[] }
const help = `create-letar ${version}

Использование: create-letar <путь> [--scope имя] [--example games] [--auth email|hub|none]
Примеры:
  create-letar my-app
  create-letar my-kami-app --auth hub
  create-letar my-games --example games
Для локальной проверки: --plugin-tarball <путь-к-tgz>
Требуются Node.js 24 (от 24.22.1) и Bun ${bunCompatible.join(' или ')}.`

function validateName(value: string, label: string): void {
  if (
    !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value)
    || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(value)
    || value.length > 193
  ) {
    throw new Error(`${label} должно быть именем в kebab-case, до 193 символов, без зарезервированных имён Windows.`)
  }
}

function assertAbsent(path: string): void {
  if (lstatSync(path, { throwIfNoEntry: false })) {
    throw new Error(`Путь уже существует: ${path}. Выбери новый каталог.`)
  }
}

async function moveWorkspace(directory: string, destination: string): Promise<void> {
  for (let attempt = 0;; attempt++) {
    assertAbsent(destination)
    try {
      renameSync(directory, destination)
      return
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      // На Windows индексатор или завершившийся процесс Nx может ненадолго удерживать каталог.
      if (process.platform !== 'win32' || attempt >= 12 || !['EPERM', 'EBUSY', 'EACCES'].includes(code ?? '')) {
        throw error
      }
      await delay(100 * (attempt + 1))
    }
  }
}

function checkPrerequisites(): void {
  const [major, minor, patch] = process.versions.node.split('.').map(Number)
  if (major !== 24 || minor < 22 || (minor === 22 && patch < 1)) {
    throw new Error(`Найдена Node.js ${process.versions.node}. Переключись на Node.js 24 от 24.22.1 и повтори команду.`)
  }
  let actual: string
  try {
    actual = execFileSync('bun', ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    throw new Error(`Bun не найден в PATH. Установи Bun ${bun}, добавь его в PATH и повтори команду.`)
  }
  if (!bunCompatible.includes(actual)) {
    throw new Error(
      `Найдена версия Bun ${actual}. Установи Bun ${
        bunCompatible.join(' или ')
      }, проверь bun --version и повтори команду.`,
    )
  }
}

async function main(): Promise<void> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
      scope: { type: 'string' },
      auth: { type: 'string' },
      example: { type: 'string' },
      'plugin-tarball': { type: 'string' },
    },
  })
  if (values.help) {
    process.stdout.write(`${help}\n`)
    return
  }
  if (values.version) {
    process.stdout.write(`${version}\n`)
    return
  }
  if (positionals.length !== 1) { throw new Error(help) }
  if (values.example !== undefined && values.example !== 'games') {
    throw new Error('Для --example доступно только games. Без флага создаётся нейтральное приложение.')
  }
  if (values.auth !== undefined && !['email', 'hub', 'none'].includes(values.auth)) {
    throw new Error('Для --auth доступны email, hub и none.')
  }
  if (values.example && values.auth && values.auth !== 'none') {
    throw new Error('У примера games своя конфигурация входа.')
  }
  const destination = resolve(positionals[0])
  const name = basename(destination)
  const scope = values.scope ?? name
  const parent = dirname(destination)
  validateName(name, 'Имя workspace')
  validateName(scope, 'Scope')
  assertAbsent(destination)
  if (!lstatSync(parent, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`Родительский каталог должен существовать: ${parent}`)
  }
  // create-nx-workspace передаёт рабочий каталог вложенной shell-команде.
  if (/["`$%!\r\n]/.test(parent) || (process.platform !== 'win32' && parent.includes('\\'))) {
    throw new Error('Выбери родительский каталог без кавычек и служебных символов командной оболочки.')
  }
  const archive = values['plugin-tarball'] && resolve(values['plugin-tarball'])
  if (archive && (!archive.endsWith('.tgz') || !lstatSync(archive, { throwIfNoEntry: false })?.isFile())) {
    throw new Error(`Укажи существующий tarball .tgz: ${archive}`)
  }
  checkPrerequisites()

  const staging = mkdtempSync(join(parent, '.create-letar-'))
  try {
    process.env.NX_SKIP_FORMAT = 'true'
    process.env.NX_DAEMON = 'false'
    const { directory } = await createWorkspace('npm', {
      name,
      workingDir: staging,
      packageManager: 'bun',
      nxCloud: 'skip',
      analytics: false,
      interactive: false,
      skipGit: true,
      cliName: 'create-letar',
    })
    const runOptions = { cwd: directory, stdio: 'inherit' } as const
    const manifestPath = join(directory, 'package.json')
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    let pluginSpec = version
    if (archive) {
      const packagePath = `.letar/packages/letar-nx-${version}.tgz`
      mkdirSync(join(directory, '.letar/packages'), { recursive: true })
      copyFileSync(archive, join(directory, packagePath))
      pluginSpec = `file:${packagePath}`
    }
    manifest.devDependencies = { nx: manifest.devDependencies.nx, [plugin]: pluginSpec, eslint, typescript }
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
    execFileSync('bun', ['install'], runOptions)

    const localRequire = createRequire(manifestPath)
    const installed = localRequire(`${plugin}/package.json`)
    if (installed.name !== plugin || installed.version !== version) {
      throw new Error(`Требуется ${plugin}@${version}, получен ${installed.name}@${installed.version}.`)
    }
    const nxManifestPath = localRequire.resolve('nx/package.json')
    const nx = join(dirname(nxManifestPath), localRequire(nxManifestPath).bin.nx)
    execFileSync(process.execPath, [
      nx,
      'g',
      `${plugin}:preset`,
      `--workspaceName=${name}`,
      `--scope=${scope}`,
      ...(values.example ? [`--example=${values.example}`] : []),
      ...(values.auth ? [`--auth=${values.auth}`] : []),
      '--no-interactive',
    ], runOptions)
    // Bun устанавливает workspace-ссылки по конечному пути, включая junction на Windows.
    rmSync(join(directory, 'node_modules'), { recursive: true, force: true, maxRetries: 12 })
    await moveWorkspace(directory, destination)
  } catch (error) {
    // Удаляем только временный каталог, сохраняя исходную причину сбоя.
    try {
      rmSync(staging, { recursive: true, force: true, maxRetries: 12 })
    } catch {
      console.error('Не удалось удалить временный каталог: ' + staging)
    }
    throw error
  }
  rmSync(staging, { recursive: true, force: true, maxRetries: 12 })
  try {
    execFileSync('bun', ['install'], { cwd: destination, stdio: 'inherit' })
    if (!existsSync(join(destination, 'bun.lock'))) { throw new Error('Bun не создал bun.lock.') }
  } catch (error) {
    throw new Error(`Файлы созданы в ${destination}. Исправь ошибку и повтори bun install.`, { cause: error })
  }
  execFileSync('bun', ['run', 'format'], { cwd: destination, stdio: 'inherit' })
  const cd = process.platform === 'win32'
    ? `Set-Location -LiteralPath '${destination.replaceAll("'", "''")}'`
    : `cd '${destination.replaceAll("'", "'\\''")}'`
  const setup = values.example ? '\n  bun run setup:games' : ''
  process.stdout.write(
    `\nWorkspace создан: ${destination}\n\n  ${cd}${setup}\n  bun run dev\n\nhttp://localhost:3000\n`,
  )
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
