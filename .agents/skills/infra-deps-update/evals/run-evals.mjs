import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Рабочее дерево и пакеты используются только для чтения. Все записи — в новом fixture.
const repo = process.cwd()
assert(existsSync(join(repo, 'scripts/check-intentional-pins.mjs')), 'Запускайте из корня Letar')
const outputBase = join(repo, '.claude/artifacts/infra-deps-skill-evals')
mkdirSync(outputBase, { recursive: true })
const output = mkdtempSync(join(outputBase, 'run-'))
const json = (path, data) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`)
}
const results = []
const manifestPath = join(repo, 'package.json')
const lockPath = join(repo, 'bun.lock')
const before = [readFileSync(manifestPath), readFileSync(lockPath)]

function command(name, executable, args, cwd, env = {}) {
  const child = spawnSync(executable, args, {
    cwd,
    windowsHide: true,
    encoding: 'utf8',
    timeout: 60000,
    env: { ...process.env, NX_DAEMON: 'false', NX_ISOLATE_PLUGINS: 'false', NX_NO_CLOUD: 'true', ...env },
  })
  writeFileSync(join(output, `${name}.log`), `${child.stdout ?? ''}${child.stderr ?? ''}`)
  if (child.error) { throw child.error }
  return child.status
}

// Replay подтверждённого репро; actual ORM/DB здесь намеренно не вызывается.
const policy = join(output, 'policy')
mkdirSync(join(policy, 'scripts/lib'), { recursive: true })
for (const name of ['scripts/check-intentional-pins.mjs', 'scripts/lib/pins.mjs']) {
  writeFileSync(join(policy, name), readFileSync(join(repo, name)))
}
const measured = [
  { version: '3.9.8', rejected: true, role: null },
  { version: '3.10.3', rejected: false, role: 'OPERATOR' },
]
json(join(policy, 'measured-lt086.json'), measured)
const names = ['@zenstackhq/orm', '@zenstackhq/plugin-policy']
const registry = {
  pins: names.map((name) => ({
    package: name,
    field: 'dependencies',
    version: '3.9.8',
    reason: 'Кандидат разрешил запрещённую смену роли',
    doc: '.claude/docs/zenstack-post-update-null-comparison-regression.md',
    unpinWhen: 'Отказ и неизменность роли подтверждены на новой версии',
  })),
}
json(join(policy, 'scripts/intentional-pins.json'), registry)
const packageFor = (version) => ({
  private: true,
  dependencies: Object.fromEntries(names.map((name) => [name, version])),
  overrides: Object.fromEntries(names.map((name) => [name, version])),
  resolutions: Object.fromEntries(names.map((name) => [name, version])),
})
json(join(policy, 'package.json'), packageFor(measured[1].version))
assert.equal(command('policy-candidate', process.execPath, ['scripts/check-intentional-pins.mjs'], policy), 1)
assert.equal(measured[1].rejected, false)
assert.equal(measured[0].rejected && measured[0].role === null, true)
json(join(policy, 'package.json'), packageFor(measured[0].version))
assert.equal(command('policy-restored', process.execPath, ['scripts/check-intentional-pins.mjs'], policy), 0)
results.push({
  id: 1,
  passed: true,
  evidence: 'Кандидат: pin-gate 1; восстановление: pin-gate 0',
  limits: 'Replay измерений LT-086, новая БД/ORM не запускалась',
})

const require = createRequire(join(repo, 'package.json'))
const chakraRoot = dirname(require.resolve('@chakra-ui/react/package.json'))
const esm = await import(pathToFileURL(join(chakraRoot, 'dist/esm/utils/memo.js')).href)
const cjs = require(join(chakraRoot, 'dist/cjs/utils/memo.cjs'))
for (const memo of [esm.memo, cjs.memo]) {
  const cached = memo((value) => Object.keys(value).join(','))
  assert.notEqual(cached({ color: 1, fontSize: 2 }), cached({ fontSize: 2, color: 1 }))
}
// Отрицательный контроль: именно сортировка ключей скрывает различие порядка.
const cache = new Map()
const sortedMemo = (value) => {
  const key = JSON.stringify(Object.keys(value).sort())
  if (!cache.has(key)) { cache.set(key, Object.keys(value).join(',')) }
  return cache.get(key)
}
assert.equal(sortedMemo({ color: 1, fontSize: 2 }), sortedMemo({ fontSize: 2, color: 1 }))
const patch = join(output, 'patch')
mkdirSync(join(patch, 'patches'), { recursive: true })
const stale = 'patches/old-memo.patch'
const neighbor = 'patches/neighbor.patch'
writeFileSync(join(patch, stale), 'Исторический патч')
writeFileSync(join(patch, neighbor), 'Соседний патч')
const patches = { '@chakra-ui/react@3.37.0': stale, 'neighbor@1.0.0': neighbor }
json(join(patch, 'package.json'), { patchedDependencies: patches })
delete patches['@chakra-ui/react@3.37.0']
unlinkSync(join(patch, stale))
json(join(patch, 'package.json'), { patchedDependencies: patches })
assert(!existsSync(join(patch, stale)))
assert.equal(readFileSync(join(patch, neighbor), 'utf8'), 'Соседний патч')
assert.deepEqual(Object.keys(patches), ['neighbor@1.0.0'])
results.push({
  id: 2,
  passed: true,
  evidence: 'Реальные ESM/CJS memo и отрицательный контроль; удалён только fixture-патч',
  version: JSON.parse(readFileSync(join(chakraRoot, 'package.json'), 'utf8')).version,
})

const workspace = join(output, 'workspace')
mkdirSync(workspace)
json(join(workspace, 'nx.json'), { plugins: [], useInferencePlugins: false, neverConnectToCloud: true })
json(join(workspace, 'package.json'), { name: 'deps-skill-fixture', private: true })
writeFileSync(
  join(workspace, 'build.mjs'),
  "import { appendFileSync, writeFileSync } from 'node:fs'; const task=process.argv[2]; if(task==='storage:db:template')writeFileSync('db-marker','executed'); appendFileSync('runs.jsonl',JSON.stringify({task,status:'success'})+'\\n');\n",
)
for (const name of ['alpha', 'beta', 'gamma', 'storage']) {
  const target = name === 'storage' ? 'db:template' : 'build'
  json(join(workspace, 'apps', name, 'project.json'), {
    name,
    targets: {
      [target]: {
        executor: 'nx:run-commands',
        cache: false,
        ...(name === 'alpha' ? { dependsOn: ['storage:db:template'] } : {}),
        options: { command: `node build.mjs ${name}:${target}`, cwd: '{workspaceRoot}' },
      },
    },
  })
}
const nx = resolve(repo, 'node_modules/nx/dist/bin/nx.js')
const node = Bun.which('node')
assert(node)
const nxRun = (label, args) => assert.equal(command(label, node, [nx, ...args], workspace), 0, `См. ${label}.log`)
nxRun('build-initial-graph', ['run-many', '-t', 'build', '--exclude=storage', '--graph=initial.json'])
const graph = JSON.parse(readFileSync(join(workspace, 'initial.json'), 'utf8'))
const taskGraph = graph.tasks
assert(taskGraph.tasks['storage:db:template'], 'exclude не должен скрыть транзитивный prerequisite')
nxRun('build-before-interruption', ['run', 'beta:build'])
const prior = [{ task: 'beta:build', status: 'success' }, { task: 'gamma:build', status: 'started' }]
json(join(workspace, 'prior.json'), prior)
const reachesDb = (id, seen = new Set()) => {
  if (id === 'storage:db:template') { return true }
  if (seen.has(id)) { return false }
  seen.add(id)
  return (taskGraph.dependencies[id] ?? []).some((dep) => reachesDb(typeof dep === 'string' ? dep : dep.id, seen))
}
const builds = Object.values(taskGraph.tasks).filter((task) => task.target.target === 'build')
const successful = new Set(prior.filter((item) => item.status === 'success').map((item) => item.task))
const excluded = builds.filter((task) => reachesDb(task.id)).map((task) => task.id)
const retry = builds.filter((task) => !successful.has(task.id) && !reachesDb(task.id)).map((task) =>
  task.target.project
)
assert.deepEqual(excluded, ['alpha:build'])
assert.deepEqual(retry, ['gamma'])
nxRun('build-retry-graph', ['run-many', '-t', 'build', `--projects=${retry.join(',')}`, '--graph=retry.json'])
const retryGraph = JSON.parse(readFileSync(join(workspace, 'retry.json'), 'utf8'))
assert(!retryGraph.tasks.tasks['storage:db:template'])
nxRun('build-retry', ['run-many', '-t', 'build', `--projects=${retry.join(',')}`])
const runs = readFileSync(join(workspace, 'runs.jsonl'), 'utf8').trim().split('\n').map((line) => JSON.parse(line))
assert.deepEqual(runs.map((item) => item.task), ['beta:build', 'gamma:build'])
assert(!existsSync(join(workspace, 'db-marker')))
results.push({
  id: 3,
  passed: true,
  successful: runs.map((item) => item.task),
  unverified: excluded,
  fullGateGreen: false,
})

const lockFixture = join(output, 'lock')
const upstream = join(lockFixture, 'upstream')
const superproject = join(lockFixture, 'repo')
const hooks = join(lockFixture, 'empty-hooks')
for (const dir of [upstream, superproject, hooks]) { mkdirSync(dir, { recursive: true }) }
const git = (label, cwd, args) => {
  const status = command(label, 'git', [
    '-c',
    `core.hooksPath=${hooks}`,
    '-c',
    'user.name=Skill Fixture',
    '-c',
    'user.email=fixture@example.test',
    ...args,
  ], cwd)
  assert.equal(status, 0, `См. ${label}.log`)
  return readFileSync(join(output, `${label}.log`), 'utf8')
}
git('lock-upstream-init', upstream, ['init'])
json(join(upstream, 'package.json'), { name: '@fixture/private-app', version: '1.0.0' })
git('lock-upstream-add', upstream, ['add', 'package.json'])
git('lock-upstream-commit', upstream, ['commit', '-m', 'Исходная версия сабмодуля'])
git('lock-root-init', superproject, ['init'])
const appPath = 'apps/private-app'
const app = join(superproject, appPath)
git('lock-submodule-add', superproject, ['-c', 'protocol.file.allow=always', 'submodule', 'add', upstream, appPath])

const fixtureRoot = { name: 'lock-fixture', private: true, workspaces: ['apps/*'] }
const makeLock = (appVersion, dependencies) => ({
  lockfileVersion: 1,
  workspaces: {
    '': { name: fixtureRoot.name, dependencies },
    [appPath]: { name: '@fixture/private-app', version: appVersion },
  },
})
const fixtureLock = join(superproject, 'bun.lock')
const fixtureManifest = join(superproject, 'package.json')
json(fixtureManifest, fixtureRoot)
json(fixtureLock, makeLock('1.0.0', {}))
git('lock-initial-add', superproject, ['add', 'package.json', 'bun.lock'])
git('lock-initial-commit', superproject, ['commit', '-m', 'Записать исходный SHA и lock'])
json(join(app, 'package.json'), { name: '@fixture/private-app', version: '1.1.0' })
git('lock-local-app-add', app, ['add', 'package.json'])
git('lock-local-app-commit', app, ['commit', '-m', 'Обновить локальную версию сабмодуля'])
const newAppSha = git('lock-local-app-sha', app, ['rev-parse', 'HEAD']).trim()

const checker = join(superproject, 'scripts/check-lock-workspace-versions.mjs')
mkdirSync(dirname(checker), { recursive: true })
writeFileSync(checker, readFileSync(join(repo, 'scripts/check-lock-workspace-versions.mjs')))
const checkLock = (label, mode, expectedStatus, expectedOutput) => {
  assert.equal(command(label, process.execPath, [checker, mode], superproject), expectedStatus, `См. ${label}.log`)
  const report = readFileSync(join(output, `${label}.log`), 'utf8')
  assert.match(report, expectedOutput)
  assert.doesNotMatch(report, /неполное покрытие/)
}
const confirmed = /проверено 2 workspace/
const rootDependencies = { 'updated-package': '^2.0.0' }
json(fixtureManifest, { ...fixtureRoot, dependencies: rootDependencies })
json(fixtureLock, makeLock('1.1.0', rootDependencies))
const localLock = readFileSync(fixtureLock)
git('lock-drift-add', superproject, ['add', 'package.json', 'bun.lock'])
checkLock('lock-worktree-valid', '--worktree', 0, confirmed)
checkLock('lock-index-drift', '--index', 1, /apps\/private-app: version package\.json=1\.0\.0 lock=1\.1\.0/)

const lockCopy = join(lockFixture, 'bun-commit.lock')
json(lockCopy, makeLock('1.0.0', rootDependencies))
const lockBlob = git('lock-hash-copy', superproject, ['hash-object', '-w', '--path=bun.lock', lockCopy]).trim()
git('lock-stage-copy', superproject, ['update-index', '--cacheinfo', `100644,${lockBlob},bun.lock`])
checkLock('lock-index-corrected', '--index', 0, confirmed)
git('lock-update-commit', superproject, ['commit', '-m', 'Обновить корневую зависимость'])
checkLock('lock-ref-corrected', '--ref=HEAD', 0, confirmed)
const committedLock = git('lock-ref-content', superproject, ['show', 'HEAD:bun.lock'])
assert.deepEqual(JSON.parse(committedLock), makeLock('1.0.0', rootDependencies))
assert.deepEqual(readFileSync(fixtureLock), localLock)
assert.equal(git('lock-local-app-sha-unchanged', app, ['rev-parse', 'HEAD']).trim(), newAppSha)
results.push({
  id: 4,
  passed: true,
  evidence: 'Рабочее дерево: 0; индекс с локальной версией: 1; исправленный индекс и HEAD: 0',
  localLockPreserved: true,
})

git('lock-stage-new-gitlink', superproject, ['add', appPath])
checkLock(
  'lock-index-new-gitlink-old-lock',
  '--index',
  1,
  /apps\/private-app: version package\.json=1\.1\.0 lock=1\.0\.0/,
)
checkLock('lock-ref-before-gitlink-commit', '--ref=HEAD', 0, confirmed)
git('lock-stage-new-lock', superproject, ['add', 'bun.lock'])
checkLock('lock-index-new-gitlink-valid', '--index', 0, confirmed)
git('lock-commit-new-gitlink', superproject, ['commit', '-m', 'Обновить SHA и lock вместе'])
checkLock('lock-ref-after-gitlink-commit', '--ref=HEAD', 0, confirmed)
assert.equal(git('lock-ref-app-sha', superproject, ['rev-parse', `HEAD:${appPath}`]).trim(), newAppSha)
results.push({
  id: 5,
  passed: true,
  evidence: 'Новый gitlink со старым lock: индекс 1, прежний HEAD 0; согласованные индекс и новый HEAD: 0',
})

const postgres = `letar-deps-eval-${randomUUID()}`
const docker = (label, args) => command(label, 'docker', args, output)
assert.equal(
  docker('postgres-start', [
    'run',
    '--rm',
    '-d',
    '--pull=never',
    '--name',
    postgres,
    '-e',
    'POSTGRES_USER=ci',
    '-e',
    'POSTGRES_PASSWORD=ci-fixture',
    '-e',
    'POSTGRES_INITDB_ARGS=--auth-host=scram-sha-256',
    '-e',
    'POSTGRES_DB=ci',
    'postgres:16-alpine',
  ]),
  0,
  'См. postgres-start.log',
)
const sql = (label, database, password, statement) =>
  docker(label, [
    'exec',
    '-e',
    `PGPASSWORD=${password}`,
    postgres,
    'psql',
    '-h',
    '127.0.0.1',
    '-U',
    'ci',
    '-d',
    database,
    '-tA',
    '-v',
    'ON_ERROR_STOP=1',
    '-c',
    statement,
  ])
try {
  let ready = false
  for (let attempt = 0; attempt < 30 && !ready; attempt++) {
    ready = sql('postgres-ready', 'ci', 'ci-fixture', 'SELECT 1') === 0
    if (!ready) { await Bun.sleep(500) }
  }
  assert(ready, 'См. postgres-ready.log')
  for (const revision of ['baseline', 'candidate']) {
    const database = `app_${revision}`
    assert.equal(sql(`postgres-${revision}-create`, 'ci', 'ci-fixture', `CREATE DATABASE ${database}`), 0)
    assert.equal(
      sql(
        `postgres-${revision}-schema`,
        database,
        'ci-fixture',
        "CREATE TABLE items (name text); INSERT INTO items VALUES ('fixture')",
      ),
      0,
    )
    const query = 'SELECT current_database(), name FROM items'
    assert.notEqual(sql(`postgres-${revision}-wrong`, database, 'wrong-password', query), 0)
    assert.match(readFileSync(join(output, `postgres-${revision}-wrong.log`), 'utf8'), /password authentication failed/)
    assert.equal(sql(`postgres-${revision}-ok`, database, 'ci-fixture', query), 0)
    assert.equal(readFileSync(join(output, `postgres-${revision}-ok.log`), 'utf8').trim(), `${database}|fixture`)
  }
} finally {
  assert.equal(docker('postgres-stop', ['stop', postgres]), 0, 'См. postgres-stop.log')
}
results.push({
  id: 6,
  passed: true,
  evidence: 'Postgres 16: обе БД отклонили неверный пароль и вернули строку с корректным паролем',
  limits: 'Исполнен слой БД на фикстурах; прогоны приложений на двух lock-файлах записаны в LT-079',
})

const templateApp = join(output, 'template-app')
for (
  const dir of [
    'scripts',
    'resources',
    'prisma/data',
    'prisma/migrations/20261024000000_init',
    'renderer/src/generated',
  ]
) {
  mkdirSync(join(templateApp, dir), { recursive: true })
}
const templateScript = 'scripts/db-template-safe.ts'
writeFileSync(join(templateApp, templateScript), readFileSync(join(repo, 'apps/animatrona', templateScript)))
writeFileSync(
  join(templateApp, 'prisma.config.ts'),
  "import { defineConfig } from 'prisma/config';\nexport default defineConfig({ schema: 'renderer/src/generated/schema.prisma', datasource: { url: 'file:prisma/data/app.db' } });\n",
)
writeFileSync(
  join(templateApp, 'renderer/src/generated/schema.prisma'),
  'datasource db {\n  provider = "sqlite"\n}\n\nmodel Item {\n  id Int @id\n}\n',
)
const tsx = require.resolve('tsx/cli')
const Database = require('better-sqlite3')
const devDb = join(templateApp, 'prisma/data/app.db')
const dev = new Database(devDb)
dev.exec('CREATE TABLE sentinel (value TEXT)')
dev.close()
const journals = ['-wal', '-shm', '-journal'].map((suffix) => devDb + suffix)
for (const journal of journals) { writeFileSync(journal, 'fixture journal') }
const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const devHashes = () => [devDb, ...journals].map(digest)
const beforeTemplate = devHashes()
assert.equal(command('sqlite-template-ok', node, [tsx, templateScript], templateApp), 0, 'См. sqlite-template-ok.log')
assert.deepEqual(devHashes(), beforeTemplate)
const templateDb = join(templateApp, 'resources/template.db')
const template = new Database(templateDb, { readonly: true, fileMustExist: true })
assert.equal(template.pragma('integrity_check', { simple: true }), 'ok')
assert.equal(template.prepare('SELECT count(*) as n FROM Item').get().n, 0)
assert.equal(
  template.prepare('SELECT migration_name FROM _prisma_migrations').get().migration_name,
  '20261024000000_init',
)
template.close()
const previousTemplate = digest(templateDb)
assert.notEqual(
  command('sqlite-template-error', node, [tsx, templateScript], templateApp, {
    PRISMA_SCHEMA_ENGINE_BINARY: join(output, 'missing-schema-engine'),
  }),
  0,
)
assert.deepEqual(devHashes(), beforeTemplate)
assert.equal(digest(templateDb), previousTemplate)
assert.deepEqual(readdirSync(join(templateApp, 'resources')), ['template.db'])
results.push({
  id: 7,
  passed: true,
  evidence: 'SQLite валиден; хеши dev-БД и трёх журналов совпали; ошибка Prisma сохранила шаблон',
})

const npmManifest = join(workspace, 'package.json')
const localBuilder = 'vendor/app-builder-lib'
json(join(workspace, localBuilder, 'package.json'), { name: 'app-builder-lib', version: '26.18.0' })
json(npmManifest, {
  name: 'deps-skill-fixture',
  private: true,
  dependencies: { 'app-builder-lib': `file:./${localBuilder}` },
  overrides: { 'app-builder-lib@26.18.0>tar': '^8.1.7' },
})
const npm = Bun.which('npm')
assert(npm)
const npmCli = process.platform === 'win32' ? join(dirname(npm), 'node_modules/npm/bin/npm-cli.js') : realpathSync(npm)
assert.notEqual(
  command('npm-scoped-override', node, [
    npmCli,
    '--cache',
    join(output, 'npm-cache'),
    'exec',
    '--offline',
    '--yes',
    '--',
    'app-builder-lib',
    '--help',
  ], workspace),
  0,
)
assert.match(readFileSync(join(output, 'npm-scoped-override.log'), 'utf8'), /EINVALIDTAGNAME/)
const scopedManifest = digest(npmManifest)
writeFileSync(join(workspace, 'check.ts'), 'const version: number = 1; console.log(`local tsx ${version}`);\n')
json(join(workspace, 'local-cli/project.json'), {
  name: 'local-cli',
  targets: { build: { command: `node "${tsx}" check.ts`, options: { cwd: '{workspaceRoot}' } } },
})
nxRun('build-with-local-cli', ['run', 'local-cli:build', '--output-style=static'])
assert.match(readFileSync(join(output, 'build-with-local-cli.log'), 'utf8'), /local tsx 1/)
assert.equal(digest(npmManifest), scopedManifest)
results.push({
  id: 8,
  passed: true,
  evidence: 'npm exec: EINVALIDTAGNAME; Nx с локальным tsx: 0, манифест с override побайтно сохранён',
})

assert.deepEqual(readFileSync(manifestPath), before[0])
assert.deepEqual(readFileSync(lockPath), before[1])
json(join(output, 'results.json'), {
  mode: 'Текущий агент: изолированные проверки и воспроизведение измерений, без независимой LLM-оценки',
  results,
})
console.log(JSON.stringify({ output, results }, null, 2))
