import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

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
  NX_SKIP_NX_CACHE: 'true',
  NX_NO_CLOUD: 'true',
  NEXT_TELEMETRY_DISABLED: '1',
}
delete env.NODE_PATH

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
run('bun', ['pm', 'pack', '--destination', artifacts], join(cli, 'dist'))
run('bun', ['pm', 'pack', '--destination', artifacts], join(repo, 'libs/nx-starter/dist'))
const args = ['x', '--package', join(artifacts, `create-letar-${version}.tgz`), 'create-letar']
const archive = join(artifacts, `letar-nx-${version}.tgz`)
console.log(`Пакеты: ${artifacts}\nВнешний workspace: ${workspace}`)
reject([...args, 'Bad_Name'], /kebab-case/)
assert.equal(existsSync(join(sandbox, 'Bad_Name')), false)
run('bun', [...args, workspace, '--scope', 'outside', '--plugin-tarball', archive])
const locked = read('bun.lock')
assert.match(locked, /workspace:\*/)
const app = JSON.parse(read('apps/game-library/package.json'))
const domain = JSON.parse(read('libs/game-library-domain/package.json'))
assert.equal(app.name, '@outside/game-library')
assert.equal(app.dependencies[domain.name], 'workspace:*')
assert.equal(domain.name, '@outside/game-library-domain')
assert.equal(domain.dependencies[app.name], undefined)
const manifest = JSON.parse(read('.letar/starter.json'))
assert.equal(manifest.schemaVersion, 1)
assert.equal(manifest.pluginVersion, version)
assert.notEqual(manifest.templateVersion, version)
for (const { path, sha256 } of manifest.managedFiles) {
  assert.equal(createHash('sha256').update(read(path)).digest('hex'), sha256, path)
}

const keep = join(workspace, 'user-file.txt')
writeFileSync(keep, 'сохранить')
reject([...args, workspace, '--plugin-tarball', archive], /уже существует/)
assert.equal(read('user-file.txt'), 'сохранить')
assert.equal(read('bun.lock'), locked)
assert.equal(existsSync(join(workspace, '.env.local')), false)
run('bun', ['install', '--frozen-lockfile'], workspace)
for (const task of ['setup', 'lint', 'typecheck', 'test', 'format:check', 'build', 'format:check']) {
  run('bun', ['run', task], workspace)
}
const localEnv = read('.env.local')
assert.match(localEnv, /^BETTER_AUTH_SECRET=[a-f0-9]{64}$/m)
run('bun', ['run', 'setup'], workspace)
assert.equal(read('.env.local'), localEnv)
const appRoot = join(workspace, 'apps/game-library')
const domainRoot = join(workspace, 'libs/game-library-domain')
const dependencyPaths = new Map()
for (
  const [root, packages] of [[workspace, ['nx', '@letar/nx']], [appRoot, ['next', domain.name]], [domainRoot, ['zod']]]
) {
  const require = createRequire(join(root, 'package.json'))
  for (const pkg of packages) {
    const path = require.resolve(pkg + '/package.json')
    assert.ok(path.startsWith(workspace + sep), pkg)
    dependencyPaths.set(pkg, path)
  }
}

const server = createServer()
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const { port } = server.address()
await new Promise((done) => server.close(done))
const next = join(dirname(dependencyPaths.get('next')), 'dist/bin/next')
async function checkHttp(mode) {
  const extra = mode === 'dev' ? ['--webpack'] : []
  const child = spawn(process.execPath, [next, mode, ...extra, '--hostname', '127.0.0.1', '--port', String(port)], {
    cwd: appRoot,
    env,
    stdio: 'inherit',
  })
  const closed = once(child, 'close')
  try {
    const end = Date.now() + 60_000
    while (Date.now() < end && child.exitCode === null) {
      let response
      try {
        response = await fetch(`http://127.0.0.1:${port}/?q=Portal&page=2`, { signal: AbortSignal.timeout(5000) })
      } catch {
        await delay(500)
        continue
      }
      assert.equal(response.status, 200)
      const html = await response.text()
      assert.match(html, /Библиотека игр/)
      assert.match(html, /href="\/\?q=Portal&amp;page=2"/)
      console.log(`HTTP 200: ${mode}`)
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
await checkHttp('start')
await checkHttp('dev')
assert.equal(existsSync(join(appRoot, 'AGENTS.md')), false)
