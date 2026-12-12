import { getProjects, readJson, type Tree, writeJson } from '@nx/devkit'
import { readFileSync } from 'node:fs'
import compatibility from '../../compatibility/compatibility.json' with { type: 'json' }

export type AuthMode = 'email' | 'hub'
const routeFiles = [
  'src/app/api/auth/[...all]/route.ts',
  'src/app/sign-in/page.tsx',
  'src/app/sign-in/panel.tsx',
  'src/app/sign-in/confirm/page.tsx',
  'src/app/sign-in/complete/page.tsx',
  'src/app/sign-in/complete/notify.tsx',
  'src/app/account/page.tsx',
  'src/app/account/view.tsx',
  'src/app/account/sign-out.tsx',
]
const sharedFiles = [
  ...routeFiles,
  'src/lib/auth.ts',
  'src/lib/auth-client.ts',
  'src/lib/auth-sync.tsx',
  'src/lib/auth-database.ts',
  'scripts/auth-db.ts',
  'AUTH.md',
  'auth.env.example',
]
const slot = '<Providers>{children}</Providers>'
const mount = '<Providers><LetarAuthSync />{children}</Providers>'
const syncImport = "import { LetarAuthSync } from '../lib/auth-sync'"

export function installAuth(tree: Tree, root: string, mode: AuthMode) {
  const marker = root + '/letar-auth.json'
  const pkgPath = root + '/package.json'
  const layoutPath = root + '/src/app/layout.tsx'
  const pkg = readJson(tree, pkgPath)
  const layout = tree.read(layoutPath, 'utf8')
  const deps = {
    '@letar/email-auth': compatibility.authDependencies['@letar/email-auth'],
    '@letar/forms': compatibility.dependencies['@letar/forms'],
    'better-auth': compatibility.authDependencies['better-auth'],
    nodemailer: compatibility.authDependencies.nodemailer,
    pg: compatibility.dependencies.pg,
    zod: compatibility.dependencies.zod,
  }
  const devDeps = {
    '@types/nodemailer': compatibility.authDependencies['@types/nodemailer'],
    '@types/pg': compatibility.dependencies['@types/pg'],
  }
  const scripts = { 'auth:migrate': 'bun scripts/auth-db.ts migrate', 'auth:allow': 'bun scripts/auth-db.ts allow' }

  if (tree.exists(marker)) {
    const current = readJson(tree, marker)
    if (current.schemaVersion === 1 && current.mode === mode) { return }
    throw new Error('Профиль уже настроен в ' + marker + '. Смену профиля и перенос аккаунтов согласуй отдельно.')
  }

  const conflicts = sharedFiles.map((file) => root + '/' + file).filter((path) => tree.exists(path))
  for (
    const path of [
      'src/app/sign-in',
      'src/app/account',
      'src/app/api/auth',
      'app',
      'pages/api/auth',
      'src/pages/api/auth',
      'src/lib/auth',
    ]
  ) {
    const folder = root + '/' + path
    if (tree.children(folder).length) { conflicts.push(folder) }
  }
  for (const file of ['auth.ts', 'src/auth.ts', 'src/lib/session.ts']) {
    const path = root + '/' + file
    if (tree.exists(path)) { conflicts.push(path) }
  }
  if (
    !layout || layout.split(slot).length !== 2 || layout.includes('LetarAuthSync') || /^\s*['"]use client/m.test(layout)
  ) {
    conflicts.push(layoutPath)
  }
  for (const [key, command] of Object.entries(scripts)) {
    if (pkg.scripts?.[key] && pkg.scripts[key] !== command) { conflicts.push(pkgPath + ' → ' + key) }
  }
  for (const [key, version] of Object.entries({ ...deps, ...devDeps })) {
    const current = pkg.dependencies?.[key] ?? pkg.devDependencies?.[key]
    if (current && current !== version) { conflicts.push(pkgPath + ' → ' + key) }
  }
  if (conflicts.length) {
    throw new Error('Согласуй интеграцию вручную. Конфликты:\n' + [...new Set(conflicts)].join('\n'))
  }

  for (const path of sharedFiles) {
    const contents = readFileSync(new URL('./files/' + path + '.template', import.meta.url), 'utf8')
    tree.write(root + '/' + path, contents.replaceAll('__LETAR_AUTH_MODE__', mode))
  }
  tree.write(layoutPath, syncImport + '\n' + layout!.replace(slot, mount))
  writeJson(tree, pkgPath, {
    ...pkg,
    dependencies: { ...pkg.dependencies, ...deps },
    devDependencies: { ...pkg.devDependencies, ...devDeps },
    scripts: { ...pkg.scripts, ...scripts },
  })
  writeJson(tree, marker, { schemaVersion: 1, mode })
}

export function authGenerator(tree: Tree, { project, mode = 'email' }: { project: string; mode?: AuthMode }) {
  if (!tree.exists('.letar/starter.json')) {
    throw new Error('Выполни генератор в workspace Letar Starter.')
  }
  const config = getProjects(tree).get(project)
  if (!config || config.projectType !== 'application' || !/^[a-z\d_-]+(?:\/[a-z\d_-]+)*$/i.test(config.root)) {
    throw new Error('Укажи имя существующего Next.js приложения с отдельным каталогом.')
  }
  const pkg = readJson(tree, config.root + '/package.json')
  if (!pkg.dependencies?.next || !pkg.dependencies?.['@chakra-ui/react']) {
    throw new Error('Приложению нужны Next.js App Router и Chakra UI.')
  }
  installAuth(tree, config.root, mode)
}
