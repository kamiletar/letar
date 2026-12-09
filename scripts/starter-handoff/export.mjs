import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import compatibility from '../../libs/nx-starter/src/compatibility/compatibility.json' with { type: 'json' }
import { presetGenerator } from '../../libs/nx-starter/src/generators/preset/generator.ts'
import { planHandoff } from './report.mjs'
import { isSecretPath, openRepository, within } from './repository.mjs'

const toolingPaths = new Set([
  'nx.json',
  'tsconfig.base.json',
  'eslint.config.mjs',
  'dprint.json',
  '.gitignore',
  '.letar/AGENTS.base.md',
  '.letar/starter.json',
  'CLAUDE.md',
  'docs/working-with-agents.md',
])
const workspaceSkill = /^\.(?:agents|claude)\/skills\/[a-z0-9-]+\/SKILL\.md$/
const plugin = '@letar/nx'
const ignoredSegments = new Set(['.git', '.claude', '.codex', '.agents', '.nx', '.next', 'node_modules', 'coverage'])
const ignoredNames = new Set(['.gitmodules', '.gitconfig', '.env.example', 'agents.local.md', '.npmrc', '.yarnrc.yml'])
const version = /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

function isWithin(directory, path) {
  const child = relative(directory, path)
  return child === '' || !isAbsolute(child) && child !== '..' && !child.startsWith('..' + sep)
}

function exclude(path, root, migrations) {
  const parts = path.toLowerCase().split('/')
  const name = parts.at(-1)
  const local = path.slice(root.length + 1)
  return isSecretPath(path) || parts.some((part) => ignoredSegments.has(part)) || ignoredNames.has(name)
    || /^(?:(?:public\/)?uploads|media|storage|dumps|backups)(?:\/|$)/i.test(local)
    || /\.(?:dump|bak|sqlite3?|pfx|crt)$/i.test(name)
    || /\.sql$/i.test(name) && !migrations.has(path)
}

function actualVersion(directory, root, name) {
  for (let folder = resolve(directory, root); isWithin(directory, folder); folder = dirname(folder)) {
    try {
      const manifest = JSON.parse(readFileSync(join(folder, 'node_modules', name, 'package.json'), 'utf8'))
      if (manifest.name === name && version.test(manifest.version)) { return manifest.version }
    } catch {
      // Пробуем ближайший родительский node_modules внутри исходного workspace.
    }
    if (folder === directory) { break }
  }
  return undefined
}

function verifyInputs({ directory, graph, project, approved, allowedPrivate, include }) {
  const current = planHandoff({ directory, graph, project, allowedPrivate })
  if (current.status === 'blocked') { throw new Error('В текущем плане есть блокеры. Повтори команду plan.') }
  if (!isDeepStrictEqual(approved, current)) {
    throw new Error('Исходные проекты или отчёт изменились. Сформируй и проверь свежий план.')
  }
  const sources = current.workspace.map(({ name }) => name).sort()
  if (JSON.stringify([...new Set(include)].sort()) !== JSON.stringify(sources)) {
    throw new Error(`Укажи --include для каждого разрешённого проекта из плана: ${sources.join(', ')}.`)
  }
  return current
}

function prepareFiles(stage, directory, report, repository, manifests) {
  const migrations = new Set(report.migrations.map(({ path }) => path))
  const files = []
  for (const { name, root, files: projectFiles } of report.workspace) {
    for (const path of projectFiles) {
      if (!within(path, root) || exclude(path, root, migrations)) { continue }
      const bytes = repository.readBytes(path)
      if (!bytes) { throw new Error(`Исходник ${path} изменился или недоступен. Повтори plan.`) }
      if (bytes.includes('-----BEGIN PRIVATE KEY-----') || bytes.includes('-----BEGIN OPENSSH PRIVATE KEY-----')) {
        throw new Error(`В ${path} найден закрытый ключ. Перенеси его в хранилище секретов.`)
      }
      const destination = join(stage, path)
      if (!isWithin(stage, destination)) { throw new Error(`Некорректный путь исходника ${path}.`) }
      mkdirSync(dirname(destination), { recursive: true })
      if (path === root + '/package.json') {
        const manifest = JSON.parse(bytes.toString('utf8'))
        for (const dependency of report.npmDependencies.filter((entry) => entry.project === name)) {
          const { kind, name: pkg, source, workspaceProject, version: declared } = dependency
          if (workspaceProject || source !== 'npm' || kind === 'peerDependencies') { continue }
          const pinned = actualVersion(directory, root, pkg) ?? (version.test(declared) ? declared : undefined)
          if (!pinned) {
            throw new Error(`${path}: не найдена установленная версия ${pkg}. Установи исходный lockfile.`)
          }
          manifest[kind][pkg] = pinned
        }
        delete manifest.publishConfig
        delete manifest.repository
        writeJson(destination, manifest)
        manifests.set(name, manifest)
      } else {
        writeFileSync(destination, bytes, { flag: 'wx' })
      }
      files.push({
        project: name,
        path,
        sourceSha256: sha256(bytes),
        exportedSha256: sha256(readFileSync(destination)),
      })
    }
  }
  return files
}

function writeJson(file, value) {
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
}

async function writeStarter(stage, name, report, archive, manifests) {
  const tree = createTreeWithEmptyWorkspace()
  await presetGenerator(tree, { workspaceName: name })
  const main = report.workspace.find(({ name }) => name === report.project)
  const rootPkg = JSON.parse(tree.read('package.json', 'utf8'))
  rootPkg.workspaces = report.workspace.map(({ root }) => root)
  for (const target of ['dev', 'start', 'build']) { rootPkg.scripts[target] = `nx run ${report.project}:${target}` }
  const nx = JSON.parse(tree.read('nx.json', 'utf8'))
  nx.defaultProject = report.project
  for (const { path, content } of tree.listChanges()) {
    if (!content || (!toolingPaths.has(path) && !workspaceSkill.test(path))) { continue }
    const file = join(stage, path)
    mkdirSync(dirname(file), { recursive: true })
    if (path === 'nx.json') {
      writeJson(file, nx)
    } else if (path === '.letar/starter.json') {
      // Хеши корневых файлов будут пересчитаны после закрепления версии установщика.
      continue
    } else {
      writeFileSync(file, content, { flag: 'wx' })
    }
  }
  if (archive) {
    const path = `.letar/packages/letar-nx-${compatibility.pluginVersion}.tgz`
    mkdirSync(dirname(join(stage, path)), { recursive: true })
    copyFileSync(archive, join(stage, path))
    rootPkg.devDependencies[plugin] = 'file:' + path
  }
  writeJson(join(stage, 'package.json'), rootPkg)

  const starter = JSON.parse(tree.read('.letar/starter.json', 'utf8'))
  for (const entry of starter.managedFiles) {
    entry.sha256 = sha256(readFileSync(join(stage, entry.path)))
  }
  starter.userFiles.push('handoff.json', '.env.example')
  writeJson(join(stage, '.letar/starter.json'), starter)
  writeFileSync(
    join(stage, 'AGENTS.md'),
    [
      '# Инструкции проекта',
      '',
      'Прочитай [.letar/AGENTS.base.md](.letar/AGENTS.base.md) и [README](README.md).',
      `Основное приложение находится в \`${main.root}\`.`,
      'Для проверки используй bun run check.',
      '',
    ].join('\n'),
    { flag: 'wx' },
  )

  const names = [...new Set(report.env.map(({ name }) => name))].sort()
  writeFileSync(join(stage, '.env.example'), names.map((name) => name + '=\n').join(''), { flag: 'wx' })
  const tasks = manifests.get(report.project)?.scripts ?? {}
  writeFileSync(
    join(stage, 'README.md'),
    [
      '# ' + name,
      '',
      'Подготовленный репозиторий для проверки переноса. Список файлов и исходных ревизий в [handoff.json](handoff.json).',
      'Подготовь конфигурацию по [.env.example](.env.example). Значения и данные приложений передаются отдельно.',
      '',
      '```sh',
      'bun install --frozen-lockfile',
      ...(tasks.generate ? [`bun run --cwd ${main.root} generate`] : []),
      'bun run lint',
      'bun run typecheck',
      'bun run test',
      'bun run build',
      'bun run start',
      '```',
      '',
      'Проверь HTTP и интеграции в отдельном окружении. Для БД и медиа нужен отдельный план передачи.',
      'Для проверки форматирования исходников используй bun run format:check.',
      '',
    ].join('\n'),
    { flag: 'wx' },
  )
}

function createLock(directory) {
  try {
    execFileSync(
      'bun',
      ['install', '--lockfile-only', '--ignore-scripts', '--registry', 'https://registry.npmjs.org'],
      {
        cwd: directory,
        stdio: 'inherit',
      },
    )
  } catch {
    throw new Error('Bun не собрал lockfile. Проверь пакет из сообщения установщика и его доступность.')
  }
  if (!lstatSync(join(directory, 'bun.lock'), { throwIfNoEntry: false })?.isFile()) {
    throw new Error('Bun не записал bun.lock.')
  }
}

export async function exportHandoff({
  directory,
  graph,
  project,
  approved,
  include,
  output,
  pluginTarball,
  allowedPrivate = [],
  lock = createLock,
}) {
  const root = realpathSync(directory)
  const parent = realpathSync(dirname(resolve(output)))
  const name = basename(output)
  const destination = join(parent, name)
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name) || isWithin(root, destination)) {
    throw new Error('Выбери новый каталог в kebab-case вне исходного монорепозитория.')
  }
  if (lstatSync(destination, { throwIfNoEntry: false })) { throw new Error('Целевой каталог уже существует.') }
  if (!/^[a-z0-9@][a-z0-9_@/.-]*$/i.test(project)) { throw new Error('Укажи корректное имя Nx-приложения.') }
  const archive = pluginTarball ? realpathSync(pluginTarball) : undefined
  if (
    archive && (basename(archive) !== `letar-nx-${compatibility.pluginVersion}.tgz` || !lstatSync(archive).isFile())
  ) {
    throw new Error(`Укажи архив letar-nx-${compatibility.pluginVersion}.tgz из сборки стартера.`)
  }
  const report = verifyInputs({ directory: root, graph, project, approved, include, allowedPrivate })
  const repository = openRepository(root, allowedPrivate)
  const reservation = join(parent, `.${name}.export-lock`)
  mkdirSync(reservation)
  try {
    const stage = mkdtempSync(join(reservation, 'workspace-'))
    try {
      const manifests = new Map()
      const files = prepareFiles(stage, root, report, repository, manifests)
      await writeStarter(stage, name, report, archive, manifests)
      await lock(stage)
      writeJson(join(stage, 'handoff.json'), {
        schemaVersion: 1,
        project,
        status: 'prepared',
        verified: false,
        source: report.workspace.map(({ name, root, revision, license }) => ({ name, root, revision, license })),
        files,
        review: report.issues,
      })
      if (lstatSync(destination, { throwIfNoEntry: false })) { throw new Error('Целевой каталог уже существует.') }
      renameSync(stage, destination)
    } finally {
      if (
        lstatSync(stage, { throwIfNoEntry: false }) && realpathSync(stage) === stage && dirname(stage) === reservation
      ) {
        rmSync(stage, { recursive: true, force: true })
      }
    }
  } finally {
    rmdirSync(reservation)
  }
  return destination
}
