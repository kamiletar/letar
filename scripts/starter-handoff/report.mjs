import { posix } from 'node:path'
import { openRepository, within } from './repository.mjs'
import { inspectFile } from './source.mjs'

const npmName = /^(?:@[a-z0-9_.-]+\/)?[a-z0-9_.-]+$/i
const dependencyKinds = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']
const registrySpecifier = /^(?:[\d.^~<>=*xX| -]+|[a-z][a-z0-9-]{0,40})$/
const sourceExtensions = /\.[cm]?[jt]sx?$/
const migrationPath = /(?:^|\/)(?:prisma\/migrations|migrations|drizzle)\/.*\.(?:sql|ts)$/i
const mediaPath = /^(public\/uploads|uploads|media|storage)(?:\/|$)/i

const integrations = {
  '@aws-sdk/client-s3': 'object-storage',
  'aws-sdk': 'aws',
  minio: 'object-storage',
  nodemailer: 'email',
  resend: 'email',
  redis: 'redis',
  ioredis: 'redis',
  stripe: 'payments',
  '@sentry/nextjs': 'monitoring',
  'better-auth': 'authentication',
  pg: 'postgresql',
  postgres: 'postgresql',
}

function packageName(specifier) {
  const parts = specifier.split('/')
  const name = parts[0]?.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]
  return npmName.test(name ?? '') ? name : undefined
}

function loadManifest(repository, root) {
  const text = repository.read(root + '/package.json')
  if (!text) { return undefined }
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function readableSource(repository, path, issues) {
  if (repository.includes(path)) { return true }
  issues(
    'blocker',
    'source-unavailable',
    { path },
    'Восстанови обычный файл из Git или замени ссылку локальным исходником.',
  )
  return false
}

function classify(kind, version) {
  if (version.startsWith('workspace:')) { return { kind, source: 'workspace' } }
  if (registrySpecifier.test(version)) { return { kind, source: 'npm', version } }
  return { kind, source: 'custom' }
}

export function planHandoff({ directory, graph, project, allowedPrivate = [] }) {
  const repository = openRepository(directory, allowedPrivate)
  const nodes = graph.nodes ?? {}
  const main = Object.hasOwn(nodes, project) ? nodes[project] : undefined
  if (!main?.data?.root || main.data.root === '.') { throw new Error('Не найден Nx-проект с отдельным каталогом.') }
  if (main.type !== 'app' && main.data.projectType !== 'application') { throw new Error('Выбери приложение Nx.') }

  const issues = []
  const issue = (level, code, location, action) => {
    issues.push({ level, code, ...location, action })
  }
  const byPackage = new Map()
  for (const [name, node] of Object.entries(nodes)) {
    const root = node.data?.root
    const access = root ? repository.privateState(root) : undefined
    const npm = node.data?.metadata?.js?.packageName ?? (
      access === 'public' || access === 'allowed' ? loadManifest(repository, root)?.name : undefined
    )
    if (npm && npmName.test(npm)) { byPackage.set(npm, name) }
  }

  const sources = []
  const npmDependencies = []
  const environment = []
  const migrations = []
  const media = []
  const services = []
  const queue = [project]
  const visited = new Set()
  for (const name of queue) {
    if (visited.has(name)) { continue }
    visited.add(name)
    const node = Object.hasOwn(nodes, name) ? nodes[name] : undefined
    const root = node?.data?.root
    if (!root || root === '.') { continue }
    const access = repository.privateState(root)
    const source = { name, root, access, files: [] }
    sources.push(source)
    if (access === 'permission-required' || access === 'source-missing') {
      issue(
        'blocker',
        'private-source',
        { path: root },
        'Уточни у владельца прав, можно ли передать исходники. Подключи разрешённый submodule, замени пакет или исключи зависимость.',
      )
      continue
    }
    source.revision = repository.revision(root)

    const manifestPath = root + '/package.json'
    const manifest = loadManifest(repository, root)
    if (manifest && npmName.test(manifest.name ?? '')) {
      source.package = manifest.name
      source.npmPrivate = manifest.private === true
      if (typeof manifest.license === 'string' && /^[a-z0-9 .()+-]{1,120}$/i.test(manifest.license)) {
        source.license = manifest.license
      }
    } else {
      issue(
        'blocker',
        'package-manifest',
        { path: manifestPath },
        'Добавь корректный package.json и зафиксируй его в Git.',
      )
    }

    for (const edge of graph.dependencies?.[name] ?? []) {
      if (Object.hasOwn(nodes, edge.target)) { queue.push(edge.target) }
    }
    const declared = new Set()
    for (const kind of dependencyKinds) {
      for (const [dependency, version] of Object.entries(manifest?.[kind] ?? {})) {
        if (!npmName.test(dependency) || typeof version !== 'string') { continue }
        declared.add(dependency)
        const specification = classify(kind, version)
        const local = byPackage.get(dependency)
        if (local) { queue.push(local) }
        if (!local && specification.source === 'workspace') {
          issue(
            'blocker',
            'workspace-dependency',
            { path: manifestPath },
            `Найди исходник ${dependency} или замени его переносимым пакетом.`,
          )
        }
        if (specification.source === 'custom') {
          issue(
            'blocker',
            'custom-dependency',
            { path: manifestPath },
            `Проверь, как установить ${dependency} вне Letar, и замени локальную или закрытую ссылку.`,
          )
        }
        npmDependencies.push({
          project: name,
          name: dependency,
          ...specification,
          ...(local ? { workspaceProject: local } : {}),
        })
        if (Object.hasOwn(integrations, dependency)) {
          services.push({ project: name, type: integrations[dependency], path: manifestPath })
        }
      }
    }
    if (
      Object.values(manifest?.scripts ?? {}).some((command) =>
        typeof command === 'string' && /(?:\.\.\/\.\.\/|\.claude\/|\/mnt\/)/.test(command)
      )
    ) {
      issue(
        'blocker',
        'workspace-script',
        { path: manifestPath },
        'Перенеси общую команду в самостоятельный проект или замени вызов документированным скриптом.',
      )
    }

    source.files = repository.files(root).filter((path) => {
      const owner = repository.privatePaths.find((candidate) => within(path, candidate))
      return (!owner || within(root, owner)) && readableSource(repository, path, issue)
    })
    for (const path of source.files) {
      const shortPath = posix.relative(root, path)
      const mediaDir = shortPath.match(mediaPath)?.[1]
      if (mediaDir) { media.push({ project: name, directory: mediaDir, path: root + '/' + mediaDir }) }
      if (migrationPath.test(shortPath) || /(?:^|\/)(?:schema\.zmodel|schema\.prisma)$/.test(shortPath)) {
        migrations.push({ project: name, path })
      }
      if (/^(?:tsconfig.*\.json|project\.json)$/.test(shortPath)) {
        const config = repository.read(path) ?? ''
        if (/\.\.\/\.\.\/|\{workspaceRoot\}\//.test(config)) {
          issue(
            'review',
            'root-config',
            { path },
            'Проверь extends, workspace-пути и команды сборки в новом репозитории.',
          )
        }
      }
      if (!sourceExtensions.test(path) && posix.basename(path) !== '.env.example') { continue }
      inspectFile(path, root, repository.read(path) ?? '', {
        issue,
        env: (variable, phase, location) => environment.push({ project: name, name: variable, phase, ...location }),
        media: (directory, location) => media.push({ project: name, directory, ...location }),
        service: (type, location) => services.push({ project: name, type, ...location }),
        import: (specifier, location) => {
          const dependency = packageName(specifier)
          const local = byPackage.get(dependency)
          const adapter = Object.hasOwn(integrations, dependency)
          const starterTool = dependency === '@letar/nx'
            && /\/(?:eslint|vitest)\.config\.[cm]?[jt]s$/.test(location.path)
          if (adapter) { services.push({ project: name, type: integrations[dependency], ...location }) }
          if (starterTool) { return }
          if (local && local !== name) { queue.push(local) }
          if ((local && local !== name || adapter || dependency?.startsWith('@letar/')) && !declared.has(dependency)) {
            issue('blocker', 'undeclared-import', location, `Объяви зависимость ${dependency} в package.json.`)
          }
        },
      })
    }
  }

  function unique(records) {
    const keyed = new Map(records.map((record) => [JSON.stringify(record), record]))
    return [...keyed.values()]
  }
  return {
    schemaVersion: 1,
    project,
    status: issues.some(({ level }) => level === 'blocker') ? 'blocked' : issues.length ? 'review' : 'ready',
    workspace: sources,
    npmDependencies: unique(npmDependencies),
    env: unique(environment),
    migrations: unique(migrations),
    media: unique(media),
    services: unique(services),
    issues: unique(issues),
  }
}

export function formatReport(report) {
  const labels = { blocked: 'есть блокеры', review: 'нужна ручная проверка', ready: 'проверки плана пройдены' }
  const lines = [
    `Переносимость ${report.project} · ${labels[report.status]}`,
    '',
    'Исходники workspace',
    ...report.workspace.map(({ name, root, access, files }) =>
      `  ${name} — ${root}, ${access}, файлов: ${files.length}`
    ),
    '',
    `Зависимости из package.json: ${report.npmDependencies.length}`,
    ...report.npmDependencies.map(({ project, name, kind, source, version }) =>
      `  ${project} · ${kind} · ${name} ${version ?? source}`
    ),
    '',
    'Переменные окружения',
    ...[...new Set(report.env.map(({ name, phase }) => `  ${name} · ${phase}`))],
    '',
    `Схемы и миграции: ${report.migrations.length}`,
    ...report.migrations.map(({ path }) => `  ${path}`),
    '',
    'Данные и интеграции',
    ...[...new Set(report.media.map(({ project, directory }) => `  ${project} · каталог ${directory}`))],
    ...[...new Set(report.services.map(({ project, type }) => `  ${project} · ${type}`))],
    '',
    'Что проверить',
    ...report.issues.map(({ level, path, line, action }) =>
      `  ${level === 'blocker' ? 'Блокер' : 'Вручную'} · ${path}${line ? ':' + line : ''} · ${action}`
    ),
  ]
  return lines.join('\n')
}
