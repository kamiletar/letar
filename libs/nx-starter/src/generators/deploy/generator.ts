import { getProjects, output, readJson, type Tree, updateJson } from '@nx/devkit'
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import compatibility from '../../compatibility/compatibility.json' with { type: 'json' }

const namePattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
const rootPattern = /^[a-z0-9][a-z0-9_-]*(?:\/[a-z0-9][a-z0-9_-]*)*$/i
const nextConfigs = ['next.config.js', 'next.config.mjs', 'next.config.ts']
const composeFiles = ['compose.yaml', 'compose.yml', 'docker-compose.yaml', 'docker-compose.yml']
const route = '/api/letar-health'

const templates: ReadonlyArray<[string, string]> = [
  ['dockerignore', '.dockerignore'],
  ['Dockerfile', 'deploy/Dockerfile'],
  ['compose.yaml', 'deploy/compose.yaml'],
  ['env.example', 'deploy/.env.example'],
  ['README.md', 'deploy/README.md'],
  ['next-standalone.mjs', 'deploy/next-standalone.mjs'],
  ['deploy.mjs', 'scripts/deploy/deploy.mjs'],
  ['profile.mjs', 'scripts/deploy/profile.mjs'],
  ['vps.mjs', 'scripts/deploy/vps.mjs'],
  ['vps.sh', 'scripts/deploy/vps.sh'],
  ['release.mjs', 'scripts/deploy/release.mjs'],
  ['release.sh', 'scripts/deploy/release.sh'],
  ['database.sh', 'scripts/deploy/database.sh'],
  ['preview.mjs', 'scripts/deploy/preview.mjs'],
  ['ingress.sh', 'scripts/deploy/ingress.sh'],
  ['ingress.mjs', 'scripts/deploy/ingress.mjs'],
]

const read = (tree: Tree, path: string) => tree.read(path, 'utf8')?.replaceAll('\r\n', '\n')

export function deployGenerator(tree: Tree, { project }: { project: string }) {
  if (!tree.exists('.letar/starter.json')) {
    throw new Error('Выполни генератор в самостоятельном workspace Letar Starter.')
  }
  const config = getProjects(tree).get(project)
  if (!namePattern.test(project) || !config || config.projectType !== 'application' || !rootPattern.test(config.root)) {
    throw new Error('Укажи имя приложения Next.js с отдельным каталогом.')
  }
  const appDir = config.root
  const pkg = readJson<{ dependencies?: Record<string, string>; devDependencies?: Record<string, string> }>(
    tree,
    appDir + '/package.json',
  )
  if (!pkg.dependencies?.next || !config.targets?.build) {
    throw new Error('Приложению нужны зависимость next и явный Nx target build.')
  }
  const appRouter = [appDir + '/src/app', appDir + '/app'].find((path) => tree.children(path).length > 0)
  if (!appRouter) { throw new Error('Для проверки контейнера нужен каталог Next.js App Router.') }
  const pathToHelper = posix.relative(appDir, 'deploy/next-standalone.mjs')
  const importHelper = `import { standaloneConfig } from '${pathToHelper}'`
  const autoConfig = `${importHelper}\n\nexport default standaloneConfig\n`
  const existingConfigs = nextConfigs.map((file) => appDir + '/' + file).filter((file) => tree.exists(file))
  const configPath = existingConfigs[0] ?? appDir + '/next.config.mjs'
  const existing = read(tree, configPath)
  const hasHelper = existing?.includes(importHelper) || existing?.includes(importHelper.replaceAll("'", '"'))
  if (
    existingConfigs.length > 1
    || existing !== undefined && existing !== autoConfig && !(hasHelper && existing.includes('...standaloneConfig'))
  ) {
    throw new Error([
      `Сохрани настройки в ${configPath} и добавь конфигурацию сборки standalone:`,
      importHelper,
      'export default { ...nextConfig, ...standaloneConfig }',
      'Повтори генерацию. Она создаст deploy/next-standalone.mjs.',
    ].join('\n'))
  }
  const replacements = {
    APP_DIRECTORY: appDir,
    APP_PROJECT: project,
    BUN_VERSION: compatibility.runtime.bun,
    NODE_VERSION: compatibility.runtime.node,
    HEALTH_PATH: route,
  }
  const render = (file: string) => {
    const source = readFileSync(new URL('./files/' + file, import.meta.url), 'utf8')
    return source.replace(/<([A-Z_]+)>/g, (original, key: keyof typeof replacements) => replacements[key] ?? original)
  }
  const entries = templates.map(([template, path]) => {
    return [path, render(template)] as const
  })
  const healthPath = appRouter + route + '/route.ts'
  const files = new Map<string, string>(entries)
  if (
    (pkg.dependencies?.prisma || pkg.devDependencies?.prisma) && tree.exists(appDir + '/prisma.config.ts')
    && tree.exists(appDir + '/schema.zmodel') && tree.children(appDir + '/prisma/migrations').length
  ) {
    files.set('deploy/prisma-migrate.mjs', render('prisma-migrate.mjs'))
  }
  const manifestPath = 'deploy/deployment.json'
  files.set(
    manifestPath,
    JSON.stringify(
      {
        schemaVersion: 1,
        project,
        appDir,
        dockerfile: 'deploy/Dockerfile',
        compose: 'deploy/compose.yaml',
        healthPath: route,
        port: 3000,
      },
      null,
      2,
    ) + '\n',
  )
  files.set(healthPath, "export function GET() {\n  return Response.json({ status: 'ok' })\n}\n")
  if (existing === undefined) { files.set(configPath, autoConfig) }

  const alreadyConfigured = read(tree, manifestPath) === files.get(manifestPath)
  const incompatible = [...files].filter(([path, value]) =>
    !alreadyConfigured && tree.exists(path) && read(tree, path) !== value
  )
    .map(([path]) => path)
  for (const root of ['', appDir + '/']) {
    for (const file of ['Dockerfile', 'Dockerfile.production', ...composeFiles]) {
      if (tree.exists(root + file)) { incompatible.push(root + file) }
    }
  }
  const scripts = {
    'deploy:init': 'node scripts/deploy/deploy.mjs init',
    'deploy:plan': 'node scripts/deploy/deploy.mjs plan',
    'deploy:bootstrap': 'node scripts/deploy/deploy.mjs bootstrap',
    deploy: 'node scripts/deploy/deploy.mjs deploy',
    'deploy:apply': 'node scripts/deploy/deploy.mjs apply',
    'deploy:status': 'node scripts/deploy/deploy.mjs status',
    'deploy:open': 'node scripts/deploy/deploy.mjs open',
    'deploy:route': 'node scripts/deploy/deploy.mjs route',
    'deploy:rollback': 'node scripts/deploy/deploy.mjs rollback',
  }
  const currentScripts = readJson<{ scripts?: Record<string, string> }>(tree, 'package.json').scripts ?? {}
  for (const [key, command] of Object.entries(scripts)) {
    if (Object.hasOwn(currentScripts, key) && currentScripts[key] !== command) {
      incompatible.push('package.json → ' + key)
    }
  }
  if (incompatible.length) {
    throw new Error(
      'Сохрани пользовательские файлы и вручную согласуй их с шаблоном деплоя: ' + incompatible.join(', '),
    )
  }
  for (const [path, value] of files) {
    if (!tree.exists(path)) { tree.write(path, value) }
  }
  const gitignore = read(tree, '.gitignore') ?? ''
  if (!gitignore.split('\n').includes('/deploy/profiles/')) {
    tree.write(
      '.gitignore',
      (gitignore && !gitignore.endsWith('\n') ? gitignore + '\n' : gitignore) + '/deploy/profiles/\n',
    )
  }
  if (Object.keys(scripts).some((key) => !Object.hasOwn(currentScripts, key))) {
    updateJson(tree, 'package.json', (json) => ({ ...json, scripts: { ...currentScripts, ...scripts } }))
  }
  output.log({
    title: 'Комплект Docker подготовлен',
    bodyLines: ['Локальная сборка и настройки описаны в deploy/README.md.'],
  })
}
