import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { generateLibrary } from '../../libs/nx-starter/src/generators/new-lib/generator.ts'
import { presetGenerator } from '../../libs/nx-starter/src/generators/preset/generator.ts'
import { exportHandoff } from './export.mjs'
import { planHandoff } from './report.mjs'

const archive = process.argv[2]
assert.ok(archive, 'Передай путь к tarball @letar/nx.')
const sandbox = mkdtempSync(join(tmpdir(), 'letar-export-smoke-'))
const directory = join(sandbox, 'source')
const output = join(sandbox, 'handoff-workspace')
const env = { ...process.env, NX_DAEMON: 'false', NX_NO_CLOUD: 'true', NEXT_TELEMETRY_DISABLED: '1' }
delete env.NODE_PATH
const run = (cwd, command, args) => execFileSync(command, args, { cwd, env, stdio: 'inherit' })
const tree = createTreeWithEmptyWorkspace()
await presetGenerator(tree, { workspaceName: 'export-fixture' })
await generateLibrary(tree, { name: 'domain', scope: 'export-fixture' }, { profile: 'public' })
const writeJson = (path, value) => tree.write(path, JSON.stringify(value, null, 2) + '\n')
const readJson = (path) => JSON.parse(tree.read(path, 'utf8'))
const webPkg = readJson('apps/web/package.json')
webPkg.dependencies['@export-fixture/domain'] = 'workspace:*'
webPkg.scripts = { generate: 'node scripts/generate.mjs' }
writeJson('apps/web/package.json', webPkg)
tree.write(
  'apps/web/next.config.mjs',
  "const nextConfig = { transpilePackages: ['@export-fixture/domain'] }\nexport default nextConfig\n",
)
const webProject = readJson('apps/web/project.json')
webProject.targets.generate = {
  executor: 'nx:run-commands',
  options: { command: 'node scripts/generate.mjs', cwd: 'apps/web' },
}
for (const target of ['build', 'test', 'typecheck']) {
  webProject.targets[target].dependsOn = ['generate']
}
writeJson('apps/web/project.json', webProject)
tree.write('libs/domain/src/index.ts', "export const prefix = 'Передача проекта'\n")
tree.write(
  'apps/web/scripts/generate.mjs',
  `import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('src/generated', { recursive: true })
const label = process.env.HANDOFF_TITLE ?? 'Проверка'
writeFileSync('src/generated/title.ts', 'export const label = ' + JSON.stringify(label) + '\\n')
`,
)
tree.write(
  'apps/web/src/app/page.tsx',
  `import { prefix } from '@export-fixture/domain'
import { label } from '../generated/title'

export default function HomePage() {
  return <h1>{prefix}: {label}</h1>
}
`,
)
tree.write(
  'apps/web/src/app/page.spec.tsx',
  `import { prefix } from '@export-fixture/domain'
import { expect, test } from 'vitest'

test('доступен общий контракт', () => {
  expect(prefix).toBe('Передача проекта')
})
`,
)
tree.write('apps/web/.env.example', 'HANDOFF_TITLE=fixture-value-removed\n')
tree.write('apps/web/prisma/migrations/initial/migration.sql', 'CREATE TABLE sample (id int);\n')
const changes = tree.listChanges().filter(({ content }) => content)
for (const { path, content } of changes) {
  const file = join(directory, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
}
run(directory, 'git', ['init', '-q'])
run(directory, 'git', ['add', '--', ...changes.map(({ path }) => path)])
run(directory, 'git', [
  '-c',
  'user.name=Handoff Fixture',
  '-c',
  'user.email=fixture@example.invalid',
  '-c',
  'commit.gpgSign=false',
  'commit',
  '-qm',
  'Fixture',
])
const graph = {
  nodes: { web: { type: 'app', data: { root: 'apps/web' } }, domain: { type: 'lib', data: { root: 'libs/domain' } } },
  dependencies: { web: [{ source: 'web', target: 'domain' }] },
}
const project = 'web'
const approved = planHandoff({ directory, graph, project })
console.log(`Исходный fixture и экспорт: ${sandbox}`)
await exportHandoff({
  directory,
  graph,
  project,
  approved,
  output,
  include: ['web', 'domain'],
  pluginTarball: resolve(archive),
})

assert.equal(readFileSync(join(output, '.env.example'), 'utf8'), 'HANDOFF_TITLE=\n')
assert.equal(existsSync(join(output, '.git')), false)
assert.equal(existsSync(join(output, 'apps/web/.env.example')), false)
const lock = readFileSync(join(output, 'bun.lock'), 'utf8')
assert.doesNotMatch(lock, /(?:github:|git\+|link:)/)
run(output, 'bun', ['install', '--frozen-lockfile'])
assert.equal(readFileSync(join(output, 'bun.lock'), 'utf8'), lock)
env.HANDOFF_TITLE = 'Синтетическое окружение'
for (const task of ['lint', 'typecheck', 'test', 'build']) { run(output, 'bun', ['run', task]) }

const socket = createServer()
socket.listen(0, '127.0.0.1')
await once(socket, 'listening')
const { port } = socket.address()
await new Promise((done) => socket.close(done))
const app = join(output, 'apps/web')
const require = createRequire(join(app, 'package.json'))
const child = spawn('node', [
  require.resolve('next/dist/bin/next'),
  'start',
  '--hostname',
  '127.0.0.1',
  '--port',
  String(port),
], {
  cwd: app,
  env,
  stdio: 'inherit',
})
const closed = once(child, 'close')
try {
  const deadline = Date.now() + 30_000
  let response
  while (Date.now() < deadline && child.exitCode === null) {
    response = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) }).catch(() => undefined)
    if (response) { break }
    await delay(250)
  }
  assert.equal(response?.status, 200)
  assert.match(await response.text(), /Передача проекта.*Синтетическое окружение/)
  console.log('Экспортированный проект установился, собрался и вернул HTTP 200.')
} finally {
  child.kill()
  await closed
}
