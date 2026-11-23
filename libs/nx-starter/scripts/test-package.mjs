import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const workspace = mkdtempSync(join(tmpdir(), 'letar-nx-package-'))
console.log(`Внешний workspace: ${workspace}`)
const env = { ...process.env, NX_DAEMON: 'false', NX_SKIP_NX_CACHE: 'true', NX_NO_CLOUD: 'true' }
delete env.NODE_PATH
function run(command, args, cwd = workspace) {
  execFileSync(command, args, { cwd, env, stdio: 'inherit' })
}
function write(path, content) {
  writeFileSync(join(workspace, path), typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n')
}

run('bun', ['pm', 'pack', '--destination', workspace], join(root, 'dist'))
const tarball = readdirSync(workspace).find((name) => name.endsWith('.tgz'))
assert.ok(tarball, 'pack должен создать tarball')
const compatibility = JSON.parse(readFileSync(join(root, 'dist/compatibility/compatibility.json'), 'utf8'))
write('package.json', {
  name: 'external-starter-check',
  private: true,
  type: 'module',
  dependencies: {
    '@letar/nx': `file:./${tarball}`,
    ...Object.fromEntries(
      ['nx', 'eslint', 'typescript', 'vitest', 'dprint', '@types/node'].map((
        name,
      ) => [name, compatibility.dependencies[name]]),
    ),
  },
  workspaces: ['libs/*', 'packages/domain/*'],
  scripts: {
    'lint:check': 'eslint src',
    'type:check': 'tsc -p tsconfig.json',
    'test:check': 'vitest run',
    'format:check': 'dprint check',
  },
})
run('bun', ['install', '--ignore-scripts'])
write(
  'eslint.config.mjs',
  "import { createEslintConfig } from '@letar/nx/eslint'\nexport default createEslintConfig()\n",
)
write(
  'vitest.config.mjs',
  "import { createVitestConfig } from '@letar/nx/vitest'\nexport default createVitestConfig()\n",
)
write('tsconfig.json', { extends: '@letar/nx/typescript/base.json', include: ['src/**/*.ts'] })
write('dprint.json', { extends: './node_modules/@letar/nx/configs/dprint.json', includes: ['src/**/*.ts'] })
mkdirSync(join(workspace, 'src'))
write('src/sum.ts', 'export const sum = (a: number, b: number): number => a + b\n')
write(
  'src/tooling.ts',
  "import { createEslintConfig, createVitestConfig, generateLibrary, type NewLibOptions } from '@letar/nx'\nexport const library: NewLibOptions = { name: 'typed', scope: 'outside' }\nexport const tooling = { eslint: createEslintConfig(), vitest: createVitestConfig(), generateLibrary }\n",
)
write(
  'src/sum.spec.ts',
  "import { expect, it } from 'vitest'\nimport { sum } from './sum'\nit('adds', () => {\n  expect(sum(2, 3)).toBe(5)\n})\n",
)
write('nx.json', {})
write('project.json', {
  name: 'external',
  targets: Object.fromEntries([
    ['lint', 'lint:check'],
    ['typecheck', 'type:check'],
    ['test', 'test:check'],
    ['format:check', 'format:check'],
  ].map(([name, script]) => [name, { executor: 'nx:run-commands', options: { command: `bun run ${script}` } }])),
})
write(
  'verify.mjs',
  `
import assert from 'node:assert/strict'
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { createEslintConfig, createVitestConfig } from '@letar/nx'
assert.equal(typeof createEslintConfig, 'function')
assert.equal(typeof createVitestConfig, 'function')
const require = createRequire(import.meta.url)
assert.equal(typeof require('@letar/nx').generateLibrary, 'function', 'API доступен загрузчику Nx через require')
const packagePath = realpathSync(require.resolve('@letar/nx/package.json'))
assert.ok(packagePath.startsWith(realpathSync(process.cwd())), 'Пакет должен находиться во внешнем workspace')
const pkg = JSON.parse(readFileSync(packagePath, 'utf8'))
assert.equal(pkg.version, '${compatibility.pluginVersion}')
assert.ok(!JSON.stringify(pkg).includes('workspace:'))
for (const key of Object.keys(pkg.exports)) {
  const specifier = key === '.' ? '@letar/nx' : '@letar/nx' + key.slice(1)
  const path = fileURLToPath(import.meta.resolve(specifier))
  assert.ok(readFileSync(path).length > 0, specifier)
}
assert.throws(() => require.resolve('@letar/nx/src/index.ts'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' })
const collection = JSON.parse(readFileSync(new URL('./generators.json', import.meta.resolve('@letar/nx/package.json')), 'utf8'))
for (const entry of Object.values(collection.generators)) {
  const [modulePath, name] = entry.factory.split('#')
  assert.ok(name, 'Nx factory должна иметь именованный экспорт')
  const generator = await import(new URL(modulePath + '.js', import.meta.resolve('@letar/nx/package.json')))
  assert.equal(typeof generator[name], 'function')
  assert.ok(JSON.parse(readFileSync(new URL(entry.schema, import.meta.resolve('@letar/nx/package.json')), 'utf8')))
}
console.log('Все публичные exports доступны, приватные пути закрыты')
`,
)
run(process.execPath, ['verify.mjs'])
const nxPackage = JSON.parse(readFileSync(join(workspace, 'node_modules/nx/package.json'), 'utf8'))
const nx = join(workspace, 'node_modules/nx', nxPackage.bin.nx)
run(process.execPath, [nx, 'g', '@letar/nx:new-lib', 'plain', '--scope=external', '--no-interactive'])
run(process.execPath, [
  nx,
  'g',
  '@letar/nx:new-lib',
  'widgets',
  '--scope=another',
  '--directory=packages/domain',
  '--react',
  '--no-interactive',
])
assert.equal(JSON.parse(readFileSync(join(workspace, 'libs/plain/package.json'))).name, '@external/plain')
assert.equal(JSON.parse(readFileSync(join(workspace, 'packages/domain/widgets/package.json'))).name, '@another/widgets')
// Проверка CLI-схемы: внутренний профиль недоступен, некорректное имя не создаёт файлов.
for (
  const [args, reason] of [
    [['invalid-name', '--scope=external', '--profile=internal'], /profile/],
    [['BadName', '--scope=external'], /pattern/],
    [['missing-scope'], /scope/],
    [['plain', '--scope=external'], /уже существует/],
  ]
) {
  assert.throws(
    () =>
      execFileSync(process.execPath, [nx, 'g', '@letar/nx:new-lib', ...args, '--no-interactive'], {
        cwd: workspace,
        env,
        stdio: 'pipe',
      }),
    (error) => reason.test(String(error.stdout) + String(error.stderr)),
    'CLI должен отклонять по ожидаемой причине',
  )
}
run('bun', ['install', '--ignore-scripts'])
run(process.execPath, [nx, 'run-many', '-t', 'format', '--projects=plain,widgets', '--output-style=static'])
run(process.execPath, [
  nx,
  'run-many',
  '-t',
  'lint,typecheck,test,format:check',
  '--output-style=static',
])
console.log('Tarball и внешний workspace проверены. Артефакты сохранены во временном каталоге.')
