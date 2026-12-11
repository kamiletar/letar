#!/usr/bin/env node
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
import { doctor } from './doctor.js'
import {
  bunCompatible,
  checkPrerequisites,
  eslint,
  node,
  plugin,
  typescript,
  validateArchive,
  validateName,
  validateParent,
  version,
} from './environment.js'

const help = `create-letar ${version}

Использование: create-letar <путь> [--scope имя] [--example games] [--auth email|hub|none]
Диагностика: create-letar <путь> --doctor [--example games] [--json]
Примеры:
  create-letar my-app
  create-letar my-kami-app --auth hub
  create-letar my-games --example games
Для локальной проверки: --plugin-tarball <путь-к-tgz>
Требуются Node.js 24 (от ${node}) и Bun ${bunCompatible.join(' или ')}.`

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
      doctor: { type: 'boolean' },
      json: { type: 'boolean' },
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
  const archive = values['plugin-tarball'] && resolve(values['plugin-tarball'])
  if (values.doctor) {
    if (values.auth) { throw new Error('Флаг --auth используется при создании workspace.') }
    doctor(destination, { profile: values.example, scope: values.scope, archive, json: values.json })
    return
  }
  if (values.json) { throw new Error('Флаг --json используется вместе с --doctor.') }
  const name = basename(destination)
  const scope = values.scope ?? name
  const parent = dirname(destination)
  validateName(name, 'Имя workspace')
  validateName(scope, 'Scope')
  assertAbsent(destination)
  validateParent(destination)
  validateArchive(archive)
  checkPrerequisites()

  const { createWorkspace } = await import('create-nx-workspace')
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
