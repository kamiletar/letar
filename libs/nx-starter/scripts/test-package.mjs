import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const workspace = mkdtempSync(join(tmpdir(), 'letar-nx-package-'))
console.log(`Внешний workspace: ${workspace}`)
const env = {
  ...process.env,
  NX_DAEMON: 'false',
  NX_SKIP_NX_CACHE: 'true',
  NX_NO_CLOUD: 'true',
  NEXT_TELEMETRY_DISABLED: '1',
}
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
  workspaces: ['libs/*', 'packages/domain/*', 'products/web/*'],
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
  `import {
  createEslintConfig,
  createVitestConfig,
  generateApplication,
  generateLibrary,
  type NewAppOptions,
  type NewLibOptions,
} from '@letar/nx'
export const library: NewLibOptions = { name: 'typed', scope: 'outside' }
export const app: NewAppOptions = { name: 'typed-app', scope: 'outside' }
export const tooling = {
  generateApplication,
  eslint: createEslintConfig(),
  vitest: createVitestConfig(),
  generateLibrary,
}
`,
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
assert.equal(typeof require('@letar/nx').generateApplication, 'function')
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
const plainSkills = 'skills/project-plain/SKILL.md'
const codexSkill = join(workspace, 'libs/plain/.agents', plainSkills)
const claudeSkill = join(workspace, 'libs/plain/.claude', plainSkills)
const customized = readFileSync(codexSkill, 'utf8') + '\nПравило внешней команды.\n'
writeFileSync(codexSkill, customized)
run(process.execPath, [nx, 'g', '@letar/nx:skills', '--project=plain', '--no-interactive'])
assert.equal(readFileSync(codexSkill, 'utf8'), customized)
assert.match(readFileSync(claudeSkill, 'utf8'), /\.\.\/\.\.\/\.\.\/\.agents\/skills\/project-plain\/SKILL.md/)
const checkSkill = [nx, 'g', '@letar/nx:skills', '--project=plain', '--check', '--no-interactive']
run(process.execPath, checkSkill)
writeFileSync(claudeSkill, customized)
assert.throws(() => execFileSync(process.execPath, checkSkill, { cwd: workspace, env, stdio: 'pipe' }))
run(process.execPath, [nx, 'g', '@letar/nx:skills', '--project=plain', '--link', '--no-interactive'])
run(process.execPath, checkSkill)
assert.equal(readFileSync(codexSkill, 'utf8'), customized)
run(process.execPath, [nx, 'g', '@letar/nx:skills', '--no-interactive'])
assert.match(readFileSync(join(workspace, '.agents/skills/end-session/SKILL.md'), 'utf8'), /name: end-session/)
for (const client of ['.agents', '.claude']) {
  const skill = join(workspace, client, 'skills/transcribe-call')
  assert.match(readFileSync(join(skill, 'SKILL.md'), 'utf8'), /name: transcribe-call/)
  assert.match(readFileSync(join(skill, 'transcribe.py'), 'utf8'), /def transcribe_gigaam/)
  assert.match(readFileSync(join(skill, 'references/setup.md'), 'utf8'), /torchaudio/)
}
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

const socket = createServer()
socket.listen(0, '127.0.0.1')
await once(socket, 'listening')
const { port } = socket.address()
await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()))
const appRoot = 'products/web/landing'
const displayName = 'Каталог "Лето" & <Зима>'
run(process.execPath, [
  nx,
  'g',
  '@letar/nx:new-app',
  'landing',
  '--scope=external',
  '--directory=products/web',
  `--port=${port}`,
  `--displayName=${displayName}`,
  '--no-interactive',
])
const app = JSON.parse(readFileSync(join(workspace, appRoot, 'package.json'), 'utf8'))
assert.equal(app.name, '@external/landing')
const expectedDependencies = { ...compatibility.dependencies, ...compatibility.authDependencies }
for (const [dependency, version] of Object.entries({ ...app.dependencies, ...app.devDependencies })) {
  assert.equal(version, expectedDependencies[dependency], dependency)
}
for (
  const [args, reason] of [
    [['landing', '--scope=external'], /уже существует/],
    [['invalid-port', '--scope=external', '--port=65536'], /65535/],
    [['internal', '--scope=external', '--profile=internal'], /profile/],
  ]
) {
  assert.throws(
    () =>
      execFileSync(process.execPath, [nx, 'g', '@letar/nx:new-app', ...args, '--no-interactive'], {
        cwd: workspace,
        env,
        stdio: 'pipe',
      }),
    (error) => reason.test(String(error.stdout) + String(error.stderr)),
  )
}
assert.equal(existsSync(join(workspace, 'apps')), false, 'Отказы new-app не записывают файлы')
run('bun', ['install', '--ignore-scripts'])
run(process.execPath, [nx, 'run-many', '-t', 'format', '--projects=plain,widgets,landing', '--output-style=static'])
run(process.execPath, [
  nx,
  'run-many',
  '-t',
  'lint,typecheck,test,format:check',
  '--output-style=static',
])

run(process.execPath, [nx, 'run', 'landing:build', '--output-style=static'])
const appDirectory = join(workspace, appRoot)
const appRequire = createRequire(join(appDirectory, 'package.json'))
const next = appRequire.resolve('next/dist/bin/next')
const server = spawn(process.execPath, [next, 'start', '--hostname', '127.0.0.1', '--port', String(port)], {
  cwd: appDirectory,
  env,
  stdio: 'inherit',
})
const closed = once(server, 'close')
try {
  const deadline = Date.now() + 30_000
  let response
  while (Date.now() < deadline && server.exitCode === null) {
    response = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) }).catch(() => undefined)
    if (response) { break }
    await delay(200)
  }
  assert.equal(response?.status, 200, 'Production Next должен вернуть HTTP 200')
  const html = await response.text()
  assert.match(html, /<h1[^>]*>Каталог &quot;Лето&quot; &amp; &lt;Зима&gt;<\/h1>/)
  assert.match(html, /<title>Каталог &quot;Лето&quot; &amp; &lt;Зима&gt;<\/title>/)
  console.log('Сгенерированное приложение запустилось и вернуло HTTP 200')
} finally {
  server.kill()
  await closed
}
run(process.execPath, [nx, 'run', 'landing:format:check', '--output-style=static'])

const presetWorkspace = mkdtempSync(join(tmpdir(), 'letar-nx-preset-'))
copyFileSync(join(workspace, tarball), join(presetWorkspace, tarball))
writeFileSync(join(presetWorkspace, 'nx.json'), '{}\n')
writeFileSync(
  join(presetWorkspace, 'package.json'),
  JSON.stringify({
    name: 'preset-check',
    private: true,
    devDependencies: { '@letar/nx': `file:./${tarball}`, nx: compatibility.dependencies.nx },
  }),
)
run('bun', ['install'], presetWorkspace)
run(process.execPath, [
  join(presetWorkspace, 'node_modules/nx', nxPackage.bin.nx),
  'g',
  '@letar/nx:preset',
  '--workspaceName=preset-check',
  '--no-interactive',
], presetWorkspace)
const presetPath = (path) => join(presetWorkspace, path)
const preset = JSON.parse(readFileSync(presetPath('package.json'), 'utf8'))
assert.equal(preset.scripts.dev, 'nx run web:dev')
assert.equal(preset.scripts.generate, undefined)
assert.ok(existsSync(presetPath('node_modules/@letar/nx/cli/check-update.js')))
assert.match(readFileSync(presetPath('.letar/AGENTS.base.md'), 'utf8'), /check-update\.js[\s\S]*отдельную сессию/)
assert.equal(preset.scripts['db:up'], undefined)
assert.deepEqual(JSON.parse(readFileSync(presetPath('.letar/starter.json'), 'utf8')).generatedFiles, [])
for (
  const path of ['apps/game-library', 'libs/game-library-domain', 'compose.yaml', '.env.example', 'scripts/setup.mjs']
) {
  assert.equal(existsSync(presetPath(path)), false, path)
}
assert.doesNotMatch(readFileSync(presetPath('AGENTS.md'), 'utf8'), /game-library/)
run('bun', ['install'], presetWorkspace)
for (const script of ['format', 'format:check', 'lint', 'typecheck', 'test', 'build']) {
  run('bun', ['run', script], presetWorkspace)
}
const presetAppRequire = createRequire(presetPath('apps/web/package.json'))
const presetServer = spawn(process.execPath, [
  presetAppRequire.resolve('next/dist/bin/next'),
  'start',
  '--hostname',
  '127.0.0.1',
  '--port',
  String(port),
], { cwd: presetPath('apps/web'), env, stdio: 'inherit' })
const presetClosed = once(presetServer, 'close')
try {
  const deadline = Date.now() + 30_000
  let response
  while (Date.now() < deadline && presetServer.exitCode === null) {
    response = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) }).catch(() => undefined)
    if (response) { break }
    await delay(200)
  }
  assert.equal(response?.status, 200, 'Нейтральное приложение должно отвечать по HTTP без Docker и БД')
  assert.match(await response.text(), /<h1[^>]*>preset-check<\/h1>/)
} finally {
  presetServer.kill()
  await presetClosed
}

const privateApp = mkdtempSync(join(tmpdir(), 'letar-attach-fixture-'))
const skillPath = '.agents/skills/project-catalog/SKILL.md'
const privateSkill = '---\nname: project-catalog\ndescription: Приватный навык каталога.\n---\n'
mkdirSync(join(privateApp, dirname(skillPath)), { recursive: true })
writeFileSync(join(privateApp, skillPath), privateSkill)
run('git', ['init', '--quiet'], privateApp)
run('git', ['add', '--', skillPath], privateApp)
run('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', 'Навык'], privateApp)
run('git', ['init', '--quiet'], presetWorkspace)
env.GIT_ALLOW_PROTOCOL = 'file'
run('bun', ['run', 'letar-attach-app', 'catalog', privateApp], presetWorkspace)
assert.match(readFileSync(presetPath(skillPath), 'utf8'), /apps\/catalog\/\.agents\/skills\/project-catalog\/SKILL\.md/)
assert.match(readFileSync(presetPath(skillPath), 'utf8'), /корня workspace прочитай `AGENTS\.md`/)
assert.equal(
  readFileSync(presetPath(skillPath), 'utf8'),
  readFileSync(presetPath('.claude/skills/project-catalog/SKILL.md'), 'utf8'),
)
assert.equal(readFileSync(presetPath(`apps/catalog/${skillPath}`), 'utf8'), privateSkill)
writeFileSync(presetPath(skillPath), '# Правила команды\n')
writeFileSync(presetPath(`apps/catalog/${skillPath}`), `${privateSkill}\nПравка проекта.\n`)
run('bun', ['run', 'letar-attach-app', 'catalog', privateApp], presetWorkspace)
assert.equal(readFileSync(presetPath(skillPath), 'utf8'), '# Правила команды\n')
assert.equal(readFileSync(presetPath(`apps/catalog/${skillPath}`), 'utf8'), `${privateSkill}\nПравка проекта.\n`)
console.log('Tarball и внешний workspace проверены. Артефакты сохранены во временном каталоге.')
