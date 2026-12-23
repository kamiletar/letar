import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

const cli = resolve(import.meta.dirname, '..')
const repo = resolve(cli, '../..')
const artifactRoot = join(repo, '.claude/artifacts')
mkdirSync(artifactRoot, { recursive: true })
const artifacts = mkdtempSync(join(artifactRoot, 'create-letar-'))
// Отдельный каталог исключает поиск модулей и настроек в родительском Letar.
const sandbox = mkdtempSync(join(tmpdir(), 'create-letar-'))
const workspace = join(sandbox, 'my-games')
const env = {
  ...process.env,
  NX_DAEMON: 'false',
  // На Windows отдельные воркеры Nx могут не подключиться к именованному каналу за 30 секунд.
  ...(process.platform === 'win32' && { NX_ISOLATE_PLUGINS: 'false' }),
  NX_TUI: 'false',
  NX_SKIP_NX_CACHE: 'true',
  NX_NO_CLOUD: 'true',
  NEXT_TELEMETRY_DISABLED: '1',
}
delete env.NODE_PATH
delete env.NO_COLOR
for (
  const key of [
    'BETTER_AUTH_URL',
    'BETTER_AUTH_SECRET',
    'COMPOSE_PROJECT_NAME',
    'DATABASE_URL',
    'GAME_LIBRARY_DEMO_SEED',
    'NODE_ENV',
    'POSTGRES_PASSWORD',
    'POSTGRES_PORT',
  ]
) {
  delete env[key]
}
const withDatabase = process.env.LETAR_STARTER_TEST_DATABASE === '1'
const withUpgrade = process.env.LETAR_STARTER_TEST_UPGRADE === '1'
const withBrowser = process.env.LETAR_STARTER_TEST_BROWSER === '1'
const doctorOnly = process.argv.includes('--doctor-only')
const reportDir = process.env.LETAR_STARTER_TEST_REPORT_DIR
assert.ok(!withBrowser || withDatabase, 'Браузерному сценарию нужна локальная PostgreSQL.')
if (reportDir) {
  mkdirSync(reportDir, { recursive: true })
  writeFileSync(join(reportDir, 'progress.log'), '')
}

// В артефакт попадают только названия этапов. Вывод команд и ответы сервера туда не копируются.
function report(step) {
  console.log(step)
  if (reportDir) { appendFileSync(join(reportDir, 'progress.log'), step + '\n') }
}

function run(cmd, args, cwd = sandbox) {
  execFileSync(cmd, args, { cwd, env, stdio: 'inherit' })
}

function reject(args, message) {
  assert.throws(
    () => execFileSync('bun', args, { cwd: sandbox, env, stdio: 'pipe' }),
    (error) => error.status === 1 && message.test(String(error.stderr)),
  )
}

function read(path) {
  return readFileSync(join(workspace, path), 'utf8')
}

const { version } = JSON.parse(readFileSync(join(cli, 'package.json'), 'utf8'))
const suppliedCli = process.env.LETAR_STARTER_CLI_ARCHIVE
const suppliedNx = process.env.LETAR_STARTER_NX_ARCHIVE
assert.equal(Boolean(suppliedCli), Boolean(suppliedNx), 'Для проверки выпуска передай оба архива.')
if (suppliedCli) {
  report('Проверка подготовленных архивов npm и создание внешнего workspace')
} else {
  report('Сборка tarball и создание внешнего workspace')
  run('bun', ['pm', 'pack', '--destination', artifacts], join(cli, 'dist'))
  run('bun', ['pm', 'pack', '--destination', artifacts], join(repo, 'libs/nx-starter/dist'))
}
const args = ['x', '--package', resolve(suppliedCli || join(artifacts, `create-letar-${version}.tgz`)), 'create-letar']
const archive = resolve(suppliedNx || join(artifacts, `letar-nx-${version}.tgz`))
const doctorFixture = pathToFileURL(join(import.meta.dirname, 'fixtures/doctor-install.mjs')).href
function createLetar(extra, fixtureEnv = {}) {
  return spawnSync('bun', [...args, ...extra], {
    cwd: sandbox,
    env: {
      ...env,
      ...fixtureEnv,
      NODE_OPTIONS: [env.NODE_OPTIONS, `--import=${doctorFixture}`].filter(Boolean).join(' '),
    },
    encoding: 'utf8',
  })
}

function diagnosis(path, status, options = [], fixtureEnv) {
  const result = createLetar([path, '--doctor', '--json', ...options], fixtureEnv)
  assert.equal(result.status, status, result.stderr || result.stdout)
  assert.equal(result.stderr, '')
  const data = JSON.parse(result.stdout)
  assert.equal(data.schemaVersion, 1)
  assert.equal(data.cliVersion, version)
  assert.equal(data.destination, path)
  assert.equal(data.ok, status === 0)
  return data
}
console.log(`Архивы npm: ${args[2]}, ${archive}\nВнешний workspace: ${workspace}`)
reject([...args, 'Bad_Name'], /kebab-case/)
assert.equal(existsSync(join(sandbox, 'Bad_Name')), false)
reject([...args, 'unexpected', '--example', 'invalid'], /только games/)
assert.equal(existsSync(join(sandbox, 'unexpected')), false)
await checkMinimalApp()
run('bun', [...args, workspace, '--scope', 'outside', '--example', 'games', '--plugin-tarball', archive])
const games = createLetar([workspace, '--doctor', '--json'])
assert.ok([0, 2].includes(games.status), games.stderr)
const gameDiagnosis = JSON.parse(games.stdout)
assert.equal(gameDiagnosis.state, 'ready')
assert.equal(gameDiagnosis.profile, 'games')
assert.ok(gameDiagnosis.checks.some(({ id }) => id === 'docker-compose'))
assert.ok(gameDiagnosis.checks.filter(({ status }) => status === 'blocked').every(({ id }) => id.startsWith('docker-')))
if (doctorOnly) {
  report('Все проверки диагностики пройдены')
  process.exit(0)
}
const locked = read('bun.lock')
assert.match(locked, /workspace:\*/)
assert.doesNotMatch(locked, /(?:github:|git\+|link:)/)
const { runtime, dependencies } = JSON.parse(
  readFileSync(join(repo, 'libs/nx-starter/src/compatibility/compatibility.json'), 'utf8'),
)
// forms-react приходит через опубликованный @letar/forms.
const publicPackages = new Set(['@letar/nx', '@letar/forms-react', ...Object.keys(dependencies)])
for (const name of new Set(locked.match(/@letar\/[\w-]+/g))) {
  assert.ok(publicPackages.has(name), `Неожиданный пакет во внешнем lockfile: ${name}`)
}
const rootPackage = JSON.parse(read('package.json'))
const tarball = `.letar/packages/letar-nx-${version}.tgz`
assert.equal(rootPackage.devDependencies['@letar/nx'], 'file:' + tarball)
assert.ok(
  readFileSync(join(workspace, tarball)).equals(readFileSync(archive)),
  'Tarball не совпадает с результатом pack',
)
assert.equal(rootPackage.devDependencies.nx, dependencies.nx)
const app = JSON.parse(read('apps/game-library/package.json'))
const domain = JSON.parse(read('libs/game-library-domain/package.json'))
assert.equal(app.name, '@outside/game-library')
assert.equal(app.dependencies[domain.name], 'workspace:*')
assert.equal(domain.name, '@outside/game-library-domain')
assert.equal(domain.dependencies[app.name], undefined)
const formsPackages = ['@letar/forms', '@letar/forms-core']
for (const pkg of formsPackages) {
  assert.equal(app.dependencies[pkg], dependencies[pkg], pkg)
}
const manifest = JSON.parse(read('.letar/starter.json'))
assert.equal(manifest.schemaVersion, 1)
assert.equal(manifest.pluginVersion, version)
assert.notEqual(manifest.templateVersion, version)
for (const { path, sha256 } of manifest.managedFiles) {
  assert.equal(createHash('sha256').update(read(path)).digest('hex'), sha256, path)
}
assert.equal(manifest.starterVersion, version)
assert.equal(
  manifest.managedFiles.find(({ path }) => path === '.letar/AGENTS.base.md')?.strategy,
  'replace-if-unmodified',
)
assert.match(read('.letar/AGENTS.base.md'), /`starterVersion`.+\.letar\/starter\.json/)
assert.match(
  read('.agents/skills/project-game-library/SKILL.md'),
  /apps\/game-library\/\.agents\/skills\/project-game-library\/SKILL\.md/,
)
assert.match(read('AGENTS.md'), /\]\(\.letar\/AGENTS\.base\.md\)/)
assert.match(read('.letar/AGENTS.base.md'), /^## Обязательные тесты$/m)
assert.match(read('README.md'), /\.letar\/AGENTS\.base\.md#обязательные-тесты/)
assert.match(read('AGENTS.md'), /\]\(\.agents\/skills\/idea-to-roadmap\/SKILL\.md\)/)
assert.match(read('.letar/AGENTS.base.md'), /\]\(\.\.\/\.agents\/skills\/idea-to-roadmap\/SKILL\.md\)/)
assert.equal(rootPackage.scripts['update-starter'], 'letar-update-starter')
const updateSkill = read('.agents/skills/update-starter/SKILL.md')
assert.ok(updateSkill.includes('node_modules/@letar/nx/generators/skills/files-workspace/update-starter/SKILL.md'))
assert.equal(read('.claude/skills/update-starter/SKILL.md'), updateSkill)
assert.match(rootPackage.scripts.check, /letar-tasks.* check/)
assert.match(read('CHANGELOG.md'), /## \[Unreleased\]/)
assert.match(read('tasks/README.md'), /bun run tasks:check/)
const planningSkill = read('.agents/skills/idea-to-roadmap/SKILL.md')
assert.match(planningSkill, /^---\r?\nname: idea-to-roadmap\r?\n/)
const coreSkill = 'node_modules/@letar/nx/generators/skills/files-workspace/idea-to-roadmap/SKILL.md'
assert.ok(planningSkill.includes(coreSkill))
assert.match(read(coreSkill), /«Продолжим»/)
const endSessionCore = 'node_modules/@letar/nx/generators/skills/files-workspace/end-session/SKILL.md'
assert.ok(read('.agents/skills/end-session/SKILL.md').includes(endSessionCore))
assert.match(read(endSessionCore), /DRY, декомпозиция/)
assert.equal(read('.claude/skills/idea-to-roadmap/SKILL.md'), planningSkill)
for (const name of ['nextjs-expert', 'nx-monorepo', 'chakra-theming', 'test-coverage-analyzer']) {
  const path = `skills/${name}/SKILL.md`
  const core = `node_modules/@letar/nx/generators/skills/files-workspace/${name}/SKILL.md`
  assert.ok(read(`.agents/${path}`).includes(core), name)
  assert.equal(read(`.claude/${path}`), read(`.agents/${path}`))
  assert.ok(read(core).includes(`name: ${name}\n`))
}
const optionalName = 'e2e-test-writer'
const optionalPath = `skills/${optionalName}/SKILL.md`
const optionalCore = `node_modules/@letar/nx/generators/skills/files-optional/${optionalName}/SKILL.md`
assert.ok(!existsSync(join(workspace, `.agents/${optionalPath}`)))
run('bun', ['run', 'nx', 'g', '@letar/nx:skills', `--skill=${optionalName}`, '--no-interactive'], workspace)
assert.ok(read(`.agents/${optionalPath}`).includes(optionalCore))
assert.equal(read(`.claude/${optionalPath}`), read(`.agents/${optionalPath}`))
assert.ok(read(optionalCore).includes(`name: ${optionalName}\n`))
assert.ok(!existsSync(join(workspace, '.agents/skills/auth-policy-validator/SKILL.md')))
assert.ok(read('AGENTS.md').includes('AGENTS.local.md'))
assert.ok(read('.gitignore').split(/\r?\n/).includes('AGENTS.local.md'))
for (const path of ['AGENTS.md', 'AGENTS.local.md', 'README.md', 'docs/**']) {
  assert.ok(manifest.userFiles.includes(path), path)
}
for (const doc of ['README.md', 'AGENTS.md', 'docs/learning-path.md']) {
  for (const [, target] of read(doc).matchAll(/\]\(([^)]+)\)/g)) {
    if (target.startsWith('http')) { continue }
    const [path] = target.split('#', 1)
    const file = path ? resolve(workspace, dirname(doc), decodeURIComponent(path)) : join(workspace, doc)
    assert.ok(existsSync(file), `${doc}: ${target}`)
  }
}

const keep = join(workspace, 'user-file.txt')
writeFileSync(keep, 'сохранить')
reject([...args, workspace, '--plugin-tarball', archive], /уже существует/)
assert.equal(read('user-file.txt'), 'сохранить')
assert.equal(read('bun.lock'), locked)
assert.equal(existsSync(join(workspace, '.env.local')), false)
run('bun', ['install', '--frozen-lockfile'], workspace)
for (const task of ['setup', 'check', 'build', 'format:check']) {
  report(`Чистый workspace: ${task}`)
  run('bun', ['run', task], workspace)
}
const localEnv = read('.env.local')
assert.match(localEnv, /^BETTER_AUTH_SECRET=[a-f0-9]{64}$/m)
run('bun', ['run', 'setup'], workspace)
assert.equal(read('.env.local'), localEnv)
assert.throws(
  () =>
    execFileSync('bun', ['run', 'setup:games'], {
      cwd: workspace,
      env: { ...env, DATABASE_URL: 'postgresql://example.invalid/game_library' },
      stdio: 'pipe',
    }),
  (error) => error.status === 1 && String(error.stderr).includes('локальную БД game_library'),
)
assert.equal(read('.env.local'), localEnv)
const appRoot = join(workspace, 'apps/game-library')
const domainRoot = join(workspace, 'libs/game-library-domain')
const dependencyPaths = new Map()
for (
  const [root, packages] of [
    [workspace, ['nx', '@letar/nx']],
    [appRoot, ['next', domain.name, ...formsPackages]],
    [domainRoot, ['zod']],
  ]
) {
  const require = createRequire(join(root, 'package.json'))
  for (const pkg of packages) {
    const path = require.resolve(pkg + '/package.json')
    assert.ok(realpathSync(path).startsWith(realpathSync(workspace) + sep), pkg)
    dependencyPaths.set(pkg, path)
  }
}
assert.equal(JSON.parse(readFileSync(dependencyPaths.get('nx'), 'utf8')).version, dependencies.nx)
assert.equal(JSON.parse(readFileSync(dependencyPaths.get('@letar/nx'), 'utf8')).version, version)
for (const pkg of formsPackages) {
  assert.equal(JSON.parse(readFileSync(dependencyPaths.get(pkg), 'utf8')).version, dependencies[pkg], pkg)
}
const requireFromForms = createRequire(dependencyPaths.get('@letar/forms'))
assert.equal(
  realpathSync(requireFromForms.resolve('@letar/forms-core/package.json')),
  realpathSync(dependencyPaths.get('@letar/forms-core')),
)
assert.equal(rootPackage.packageManager, `bun@${runtime.bun}`)
assert.equal(rootPackage.engines.bun, runtime.bunCompatible.join(' || '))

const server = createServer()
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const { port } = server.address()
await new Promise((done) => server.close(done))
const next = join(dirname(dependencyPaths.get('next')), 'dist/bin/next')
async function availablePort() {
  const socket = createServer()
  socket.listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const address = socket.address()
  await new Promise((done) => socket.close(done))
  return address.port
}

async function checkMinimalApp() {
  const started = performance.now()
  report('Нейтральное приложение: создание одной командой')
  const parent = join(sandbox, 'starter checks')
  mkdirSync(parent)
  const project = join(parent, 'my-app')
  report('Диагностика: свободный путь, версия Bun, занятый путь и повтор после сбоя')
  const healthy = diagnosis(project, 0)
  assert.equal(healthy.state, 'absent')
  assert.equal(healthy.profile, 'minimal')
  assert.equal(healthy.checks.find(({ id }) => id === 'node').actual, process.versions.node)
  assert.equal(healthy.checks.some(({ id }) => id.startsWith('docker')), false)
  assert.deepEqual(readdirSync(parent), [])
  const bunVersion = healthy.checks.find(({ id }) => id === 'bun').expected
  const unsupported = diagnosis(project, 2, [], { LETAR_TEST_BUN_VERSION: '9.0.0' })
  assert.deepEqual(unsupported.checks.find(({ id }) => id === 'bun'), {
    id: 'bun',
    status: 'blocked',
    expected: bunVersion,
    actual: '9.0.0',
    detail: null,
    nextStep: 'Установи совместимую версию Bun и проверь bun --version.',
  })
  const occupied = join(parent, 'occupied')
  mkdirSync(occupied)
  const unrelatedFile = join(occupied, 'keep.txt')
  writeFileSync(unrelatedFile, 'existing content\n')
  assert.equal(diagnosis(occupied, 2).state, 'foreign')
  assert.equal(diagnosis(unrelatedFile, 2).state, 'foreign')
  assert.equal(readFileSync(unrelatedFile, 'utf8'), 'existing content\n')
  const attempt = createLetar([project, '--plugin-tarball', archive], { LETAR_TEST_FAIL_INSTALL: project })
  assert.equal(attempt.status, 1, attempt.stderr || attempt.stdout)
  assert.match(attempt.stderr, /повтори bun install/)
  const partial = diagnosis(project, 2)
  assert.equal(partial.state, 'incomplete')
  assert.equal(partial.starterVersion, version)
  assert.equal(partial.checks.find(({ id }) => id === 'installed:@letar/nx').actual, null)
  assert.match(partial.nextStep, /bun install/)
  assert.equal(existsSync(join(project, 'node_modules')), false)
  run('bun', ['install'], project)
  assert.equal(diagnosis(project, 0).state, 'ready')
  const human = createLetar([project, '--doctor'])
  assert.equal(human.status, 0, human.stderr)
  assert.match(human.stdout, /workspace установлен/)
  assert.match(human.stdout, /Следующий шаг.*bun run dev/)
  const agents = join(project, 'AGENTS.md')
  const instructions = readFileSync(agents)
  rmSync(agents)
  const missingInstructions = diagnosis(project, 2)
  assert.equal(missingInstructions.state, 'incomplete')
  assert.match(missingInstructions.nextStep, /Восстанови AGENTS\.md/)
  writeFileSync(agents, instructions)
  run('bun', ['run', 'format'], project)
  const manifest = JSON.parse(readFileSync(join(project, '.letar/starter.json'), 'utf8'))
  assert.deepEqual(manifest.generatedFiles, [])
  assert.ok(manifest.userFiles.includes('docs/**'))
  assert.match(readFileSync(join(project, 'AGENTS.md'), 'utf8'), /docs\/working-with-agents\.md/)
  assert.match(readFileSync(join(project, 'README.md'), 'utf8'), /\.letar\/AGENTS\.base\.md#обязательные-тесты/)
  assert.match(readFileSync(join(project, 'docs/working-with-agents.md'), 'utf8'), /Git SHA/)
  for (
    const path of [
      'skills/end-session/SKILL.md',
      'skills/task-handoff/SKILL.md',
      'skills/transcribe-call/SKILL.md',
      'skills/zenstack/SKILL.md',
      'skills/better-auth/SKILL.md',
      'skills/forms/SKILL.md',
    ]
  ) {
    assert.equal(
      readFileSync(join(project, '.agents', path), 'utf8'),
      readFileSync(join(project, '.claude', path), 'utf8'),
    )
  }
  assert.match(readFileSync(join(project, 'apps/web/.agents/skills/project-web/SKILL.md'), 'utf8'), /name: project-web/)
  assert.ok(existsSync(join(project, 'bun.lock')), 'Установщик должен создать lockfile')
  for (const path of ['compose.yaml', '.env.local', 'apps/game-library']) {
    assert.equal(existsSync(join(project, path)), false)
  }
  if (doctorOnly) { return }
  const devPort = await availablePort()
  const origin = `http://127.0.0.1:${devPort}`
  const devStartupTimeoutMs = 120_000
  const child = spawn('bun', ['run', 'dev', `--port=${devPort}`, '--output-style=stream'], {
    cwd: project,
    env,
    detached: process.platform !== 'win32',
    stdio: 'inherit',
  })
  const closed = once(child, 'close')
  try {
    // Первый ответ включает построение графа Nx и холодную компиляцию Next.js.
    const deadline = performance.now() + devStartupTimeoutMs
    let response
    let html
    let lastError
    while (child.exitCode === null && child.signalCode === null) {
      const remaining = Math.ceil(deadline - performance.now())
      if (remaining <= 0) { break }
      try {
        response = await fetch(origin, { signal: AbortSignal.timeout(Math.min(30_000, remaining)) })
        html = await response.text()
        break
      } catch (error) {
        lastError = error.cause?.code ?? error.name
        response = undefined
      }
      await delay(250)
    }
    assert.equal(
      response?.status,
      200,
      `bun run dev не вернул HTTP 200 за ${devStartupTimeoutMs} мс (${origin}, код процесса: ${
        child.exitCode ?? child.signalCode ?? 'работает'
      }, последняя ошибка: ${lastError ?? 'нет'})`,
    )
    assert.match(html, /<h1[^>]*>my-app<\/h1>/)
    const seconds = ((performance.now() - started) / 1000).toFixed(1)
    report(`Нейтральное приложение: bun run dev вернул HTTP 200 · ${seconds} с, 2 команды`)
  } finally {
    if (child.exitCode === null) {
      if (process.platform === 'win32') {
        try {
          execFileSync('taskkill.exe', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
        } catch {
          child.kill()
        }
      } else {
        process.kill(-child.pid, 'SIGTERM')
      }
    }
    await closed
  }
  run('bun', ['install', '--frozen-lockfile'], project)
  run('bun', ['run', 'check'], project)
}

async function checkAuth(origin) {
  async function post(path, body, cookie) {
    return fetch(origin + '/api/auth/' + path, {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json', ...(cookie && { cookie }) },
      body: JSON.stringify(body),
    })
  }

  async function session(cookie) {
    const response = await fetch(origin + '/api/auth/get-session', { headers: cookie ? { cookie } : {} })
    assert.equal(response.status, 200)
    return response.json()
  }

  const ids = []
  let browserCookie
  const browser = withBrowser ? await import('./test-reference-browser.mjs') : undefined
  for (const label of ['a', 'b']) {
    const email = `fixture-${label}@example.com`
    const password = createHash('sha256').update(localEnv + label).digest('hex')
    const account = { email, password, name: `Fixture ${label}` }
    let signupCookie
    if (browser && label === 'a') {
      report('Chromium: регистрация с клавиатуры')
      signupCookie = await browser.signUpWithBrowser(origin, account)
    } else {
      const signup = await post('sign-up/email', account)
      assert.equal(signup.status, 200)
      signupCookie = signup.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ')
    }
    assert.ok(signupCookie.includes('my-games-games.session_token='), 'Регистрация не создала сеанс')
    const signedUp = await session(signupCookie)
    assert.equal(signedUp.user.email, email)
    ids.push(signedUp.user.id)
    assert.equal((await post('sign-out', {}, signupCookie)).status, 200)
    assert.ok(await session(signupCookie) === null, 'Сеанс регистрации сохранился после выхода')

    const signin = await post('sign-in/email', { email, password })
    assert.equal(signin.status, 200)
    const signinCookie = signin.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ')
    assert.equal((await session(signinCookie)).user.id, signedUp.user.id)
    if (withBrowser && label === 'a') {
      browserCookie = signinCookie
    } else {
      assert.equal((await post('sign-out', {}, signinCookie)).status, 200)
      assert.ok(await session(signinCookie) === null, 'Сеанс входа сохранился после выхода')
    }
  }
  assert.ok(await session() === null, 'Гостевой запрос получил сеанс')
  report('PostgreSQL: права, фильтры, totals и пагинация')
  const check = join(appRoot, 'test-data.ts')
  writeFileSync(check, readFileSync(join(cli, 'scripts/test-data.ts.fixture')), { flag: 'wx' })
  try {
    run('bun', [check, ...ids], appRoot)
  } finally {
    rmSync(check)
  }
  if (browser) {
    assert.ok(browserCookie)
    await browser.checkReferenceBrowser(origin, browserCookie, {
      email: 'fixture-b@example.com',
      password: createHash('sha256').update(localEnv + 'b').digest('hex'),
    }, { report, reportDir })
    assert.ok(await session(browserCookie) === null, 'Браузерный выход не завершил сеанс')
  }
}

async function checkHttp(mode) {
  report(`HTTP: запуск ${mode}`)
  const origin = `http://127.0.0.1:${port}`
  const extra = mode === 'dev' ? ['--webpack'] : []
  const child = spawn(process.execPath, [next, mode, ...extra, '--hostname', '127.0.0.1', '--port', String(port)], {
    cwd: appRoot,
    env: { ...env, BETTER_AUTH_URL: origin },
    stdio: 'inherit',
  })
  const closed = once(child, 'close')
  try {
    const end = Date.now() + 60_000
    while (Date.now() < end && child.exitCode === null) {
      let response
      let html
      try {
        response = await fetch(origin + (withDatabase ? '/?q=Portal&page=2' : '/account'), {
          signal: AbortSignal.timeout(10_000),
        })
        html = await response.text()
      } catch {
        await delay(500)
        continue
      }
      assert.equal(response.status, 200)
      if (withDatabase) {
        assert.match(html, /Библиотека игр/)
        assert.match(html, /value="Portal"/)
        assert.match(html, /Страница (?:<!-- -->)?2/)
        assert.equal(new URL(response.url).pathname, '/catalog')
        assert.equal((await fetch(origin + '/account')).status, 200)
      } else {
        assert.match(html, /Учётная запись/)
      }
      if (withDatabase && mode === 'start') {
        const game = await fetch(origin + '/games/demo-archive')
        assert.equal(game.status, 200)
        const gameMarkup = await game.text()
        assert.match(gameMarkup, /PlayStation 5/)
        assert.doesNotMatch(gameMarkup, /Редактировать игру/)
        assert.equal((await fetch(origin + '/games/new', { redirect: 'manual' })).status, 307)
        assert.equal((await fetch(origin + '/games/unknown')).status, 404)
        const platforms = await fetch(origin + '/references/platforms')
        assert.equal(platforms.status, 200)
        assert.match(await platforms.text(), /PlayStation 5/)
        const genres = await fetch(origin + '/references/genres')
        assert.equal(genres.status, 200)
        const markup = await genres.text()
        assert.match(markup, /Приключение/)
        assert.doesNotMatch(markup, /Добавить запись/)
        assert.equal((await fetch(origin + '/references/unknown')).status, 404)
        assert.equal((await fetch(origin + '/library', { redirect: 'manual' })).status, 307)
        assert.equal((await fetch(origin + '/api/game-lists/library')).status, 401)
        assert.equal((await fetch(origin + '/api/game-lists/catalog?yearFrom=3000')).status, 400)
        assert.equal((await fetch(origin + '/api/game-lists/catalog?family=INVALID')).status, 400)
        await checkAuth(origin)
      }
      report(`HTTP 200: ${mode}`)
      return
    }
    throw new Error(`Next.js ${mode} не ответил вовремя`)
  } finally {
    if (child.exitCode === null && process.platform === 'win32') {
      // Next dev запускает дочерний сервер. На Windows нужно завершить всё дерево.
      try {
        execFileSync('taskkill.exe', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
      } catch {
        child.kill()
      }
    } else {
      child.kill()
    }
    await closed
  }
}
if (withDatabase) {
  const dbPort = await availablePort()
  writeFileSync(join(workspace, '.env.local'), localEnv.replace(/^POSTGRES_PORT=.*$/m, `POSTGRES_PORT=${dbPort}`))
}
try {
  if (withDatabase) {
    const envBeforeSetup = read('.env.local')
    for (const task of ['setup:games', 'setup:games', 'db:migrate:dev', 'db:seed:platforms']) {
      report(`PostgreSQL: ${task}`)
      run('bun', ['run', task], workspace)
    }
    assert.equal(read('.env.local'), envBeforeSetup)
    assert.throws(() =>
      execFileSync('bun', ['run', 'db:seed'], {
        cwd: workspace,
        env: { ...env, NODE_ENV: 'production' },
        stdio: 'pipe',
      }), (error) => error.status === 1 && String(error.stderr).includes('только для локальной базы'))
  }
  if (withUpgrade) {
    report('Обновление: baseline, конфликт, возобновление и повтор')
    if (withDatabase) { report('Обновление: сохранность строк PostgreSQL и журнала миграций') }
    const { checkUpgrade } = await import('./test-upgrade.mjs')
    const dbFixture = join(appRoot, 'test-upgrade-data.ts')
    function database(action) {
      writeFileSync(dbFixture, readFileSync(join(cli, 'scripts/fixtures/upgrade/database.ts.fixture')), { flag: 'wx' })
      try {
        run('bun', [dbFixture, action], appRoot)
      } finally {
        rmSync(dbFixture)
      }
    }
    try {
      await checkUpgrade({
        workspace,
        artifacts,
        archive,
        dist: join(repo, 'libs/nx-starter/dist'),
        env,
        database: withDatabase ? database : undefined,
      })
    } finally {
      if (withDatabase) { rmSync(join(workspace, '.letar/fixture-db-state.json'), { force: true }) }
    }
    report('Обновление пройдено')
  }
  await checkHttp('start')
  await checkHttp('dev')
} finally {
  if (withDatabase) {
    run('docker', ['compose', '--env-file', '.env.local', 'down', '--volumes'], workspace)
  }
}
assert.match(readFileSync(join(appRoot, 'AGENTS.md'), 'utf8'), /\.agents\/skills\/project-game-library\/SKILL.md/)
report('Все включённые проверки пройдены')
