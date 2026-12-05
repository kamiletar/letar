import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { inTerminal } from './gate-terminal.mjs'

assert.equal(process.platform, 'linux', 'Для SSH/Compose gate нужен Linux с Docker и util-linux.')
const archive = (key) => {
  assert.ok(process.env[key], `Укажи ${key}.`)
  return resolve(process.env[key])
}
const nx = archive('LETAR_STARTER_NX_ARCHIVE')
const cli = archive('LETAR_STARTER_CLI_ARCHIVE')
const reportDir = archive('LETAR_STARTER_TEST_REPORT_DIR')
mkdirSync(reportDir, { recursive: true })
const sandbox = mkdtempSync(join(tmpdir(), 'letar-handoff-gate-'))
const id = 'letar-gate-' + randomBytes(5).toString('hex')
const image = id + ':vps'
const account = 'fixture'
const identity = join(sandbox, 'identity')
const knownHosts = join(sandbox, 'known_hosts')
const bin = join(sandbox, 'bin')
const env = { ...process.env, NX_DAEMON: 'false', NX_NO_CLOUD: 'true', NEXT_TELEMETRY_DISABLED: '1' }
for (
  const key of [
    'NODE_PATH',
    'NX_WORKSPACE_ROOT_PATH',
    'NX_TASK_TARGET_PROJECT',
    'NX_TASK_TARGET_TARGET',
    'NX_TASK_TARGET_CONFIGURATION',
  ]
) {
  delete env[key]
}
const evidence = join(reportDir, 'handoff.jsonl')
writeFileSync(evidence, '')

const run = (program, args, { cwd = sandbox, ...options } = {}) =>
  execFileSync(program, args, { cwd, env, encoding: 'utf8', ...options })
const docker = (...args) => run('docker', args).trim()
const remote = (...args) => docker('exec', id, ...args)
const git = (cwd, ...args) =>
  run('git', [
    '-c',
    'user.name=Starter Fixture',
    '-c',
    'user.email=fixture@example.invalid',
    '-c',
    'commit.gpgSign=false',
    ...args,
  ], { cwd }).trim()
const bun = (cwd, ...args) => run('bun', args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] })
const status = (cwd, ...args) => JSON.parse(bun(cwd, 'run', 'deploy:status', '--json', ...args))
const commit = (cwd, message) => {
  git(cwd, 'add', '.')
  git(cwd, 'commit', '-qm', message)
  return git(cwd, 'rev-parse', 'HEAD')
}
function report(step, start, details = {}) {
  const entry = {
    step,
    environment: 'disposable Linux VPS container',
    seconds: Math.round(performance.now() - start) / 1000,
    ...details,
  }
  appendFileSync(evidence, JSON.stringify(entry) + '\n')
  console.log(`${entry.step} (${entry.seconds} c)`)
}
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const confirmVps = /Подготовить VPS\? Введи «да» \[нет\]: /
const confirmRelease = /Выпустить эту ревизию\? Введи «([a-f0-9]{12})»: /
const terminal = (cwd, args, prompts, checkPreview) => inTerminal({ cwd, env, commands: [args], prompts, checkPreview })

async function retry(test, message) {
  for (let count = 0; count < 60; count++) {
    try {
      return await test()
    } catch (error) {
      if (count === 59) { throw new Error(message, { cause: error }) }
    }
    await delay(500)
  }
}

function assertBody(url, label) {
  return retry(async () => {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) })
    assert.equal(response.status, 200)
    if (!(await response.text()).includes(label)) { throw new Error('В HTTP-ответе нет ожидаемой редакции.') }
    const health = await fetch(url + '/api/letar-health', { signal: AbortSignal.timeout(2000) })
    assert.equal(health.status, 200)
  }, 'Preview не вернул страницу и health.')
}

async function startVps() {
  docker('build', '-q', '--tag', image, '-f', join(import.meta.dirname, 'gate-vps.Dockerfile'), sandbox)
  const network = process.env.LETAR_STARTER_GATE_NETWORK
  const networking = network ? ['--network', network] : ['--publish', '127.0.0.1::22']
  docker(
    'run',
    '-d',
    '--privileged',
    '--cgroupns=private',
    '--tmpfs',
    '/run',
    '--tmpfs',
    '/run/lock',
    '--name',
    id,
    ...networking,
    image,
  )
  const host = network ? id : '127.0.0.1'
  const port = network ? 22 : Number(docker('port', id, '22/tcp').split(':').at(-1))
  const ssh = run('which', ['ssh']).trim()
  mkdirSync(bin)
  writeFileSync(
    join(bin, 'ssh'),
    `#!/bin/sh\nexec "${ssh}" -F none -o UserKnownHostsFile="${knownHosts}" -o GlobalKnownHostsFile=/dev/null "$@"\n`,
    { mode: 0o700 },
  )
  env.PATH = bin + ':' + env.PATH
  run('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', identity])
  if (port === 22) {
    env.SSH_AUTH_SOCK = join(sandbox, 'ssh-agent.sock')
    const agent = run('ssh-agent', ['-s', '-a', env.SSH_AUTH_SOCK])
    env.SSH_AGENT_PID = /SSH_AGENT_PID=(\d+)/.exec(agent)?.[1]
    assert.ok(env.SSH_AGENT_PID)
    run('ssh-add', [identity])
  }
  const pub = readFileSync(identity + '.pub', 'utf8')
  run('docker', [
    'exec',
    '-i',
    id,
    'install',
    '-o',
    account,
    '-g',
    account,
    '-m',
    '0600',
    '/dev/stdin',
    '/home/fixture/.ssh/authorized_keys',
  ], { input: pub })
  const key = remote('cat', '/etc/ssh/ssh_host_ed25519_key.pub').split(' ').slice(0, 2).join(' ')
  writeFileSync(knownHosts, `${port === 22 ? host : `[${host}]:${port}`} ${key}\n`, { mode: 0o600 })
  await retry(
    () =>
      run('ssh', [
        '-o',
        'BatchMode=yes',
        '-o',
        'ConnectTimeout=2',
        '-i',
        identity,
        '-p',
        String(port),
        `${account}@${host}`,
        'true',
      ]),
    'Не запустился SSH тестового VPS.',
  )
  return { host, port }
}

function profilePrompts(project, ssh, database = '', identityPath = identity) {
  return [
    [/ID проекта[^\r\n]*: $/, project],
    [/Окружение[^\r\n]*: $/, ''],
    [/SSH host[^\r\n]*: $/, ssh.host],
    [/SSH user[^\r\n]*: $/, account],
    [/SSH port[^\r\n]*: $/, String(ssh.port)],
    [/SSH identity[^\r\n]*: $/, 'file'],
    [/Путь к файлу SSH identity[^\r\n]*: $/, identityPath],
    [/База \(none[^\r\n]*: $/, database],
    ...(database === 'postgres-external' ? [[/Имя внешней базы[^\r\n]*: $/, 'customer']] : []),
    [/Сохранить профиль\?[^\r\n]*: $/, 'да'],
  ]
}

function firstPreviewPrompts(project, ssh, save = 'да') {
  const [projectPrompt, , host, user, port, sshIdentity, key, database, savePrompt] = profilePrompts(project, ssh)
  const useDefault = ssh.port === 22
  return [
    host,
    user,
    [/Изменить параметры превью\?[^\r\n]*: $/, useDefault ? '' : 'да'],
    ...(useDefault ? [] : [projectPrompt, port, sshIdentity, key, database]),
    [savePrompt[0], save],
  ]
}

async function createApp(name) {
  const start = performance.now()
  const cwd = join(sandbox, id + '-' + name)
  bun(sandbox, 'x', '--package', cli, 'create-letar', cwd, '--plugin-tarball', nx)
  bun(cwd, 'x', 'nx', 'g', '@letar/nx:deploy', '--project=web', '--interactive=false')
  git(cwd, 'init', '-q')
  commit(cwd, 'Baseline from Letar Starter')
  const file = join(cwd, 'apps/web/src/app/page.tsx')
  const change = (label) => {
    writeFileSync(file, `export default function HomePage() {\n  return <h1>${label}</h1>\n}\n`)
    bun(cwd, 'run', 'format')
    return commit(cwd, label)
  }
  const label = `Starter gate ${name} one`
  const revision = change(label)
  report('create and commit ' + name, start, { revision, commands: 2 })
  return { cwd, label, revision, change }
}

async function deploy(app, imageLabel, expected, prompts = [[confirmRelease, (match) => match[1]]]) {
  const result = await terminal(app.cwd, ['deploy'], prompts, (url) => assertBody(url, imageLabel))
  const current = status(app.cwd)
  assert.equal(current.health, 'healthy')
  assert.equal(current.active.sha, expected)
  return { ...result, current }
}

async function production(app, project, ssh) {
  const domain = project + '.letar.test'
  const settings = join(sandbox, project + '-production.json')
  writeFileSync(
    settings,
    JSON.stringify({
      schemaVersion: 1,
      projectId: project,
      environment: 'production',
      ssh: { ...ssh, user: account, identity: 'file', identityFile: identity },
      access: { mode: 'domain', domain, proxy: 'managed', tls: 'internal' },
      database: 'none',
    }),
    { mode: 0o600 },
  )
  bun(app.cwd, 'run', 'deploy:init', '--profile', 'production', '--from', settings, '--yes')
  await terminal(app.cwd, ['deploy', '--profile', 'production'], [
    [confirmVps, 'да'],
    [confirmRelease, (match) => match[1]],
    [/Настроить Caddy\? Введи «да»: /, 'да'],
  ])
  return domain
}

function checkProduction(domain, label) {
  const body = remote(
    'bash',
    '-ec',
    [
      'docker exec letar-starter-caddy cat /data/caddy/pki/authorities/local/root.crt >/tmp/letar-gate-ca.crt',
      'curl --noproxy "*" --fail --silent --cacert /tmp/letar-gate-ca.crt --resolve "$1:443:127.0.0.1" "https://$1/"',
    ].join('\n'),
    '--',
    domain,
  )
  assert.ok(body.includes(label))
}

try {
  const started = performance.now()
  const ssh = await startVps()
  report('start fixture', started, { cliSha256: sha(cli), nxSha256: sha(nx) })
  const alpha = await createApp('alpha')
  const beta = await createApp('beta')
  const cancelStart = performance.now()
  const before = run('docker', [
    'exec',
    id,
    'bash',
    '-ec',
    '! command -v docker && test ! -d /home/fixture/.local/share/letar',
  ])
  const alphaProfile = join(alpha.cwd, 'deploy/profiles/preview.json')
  const wizardCancelled = await terminal(alpha.cwd, ['deploy'], firstPreviewPrompts(id + '-alpha', ssh, 'нет'))
  assert.throws(() => readFileSync(alphaProfile), { code: 'ENOENT' })
  report('cancel before saving profile', cancelStart, { nonEmptyAnswers: wizardCancelled.nonEmptyAnswers })

  const alphaPrompts = firstPreviewPrompts(id + '-alpha', ssh)
  const cancelled = await terminal(alpha.cwd, ['deploy'], [...alphaPrompts, [confirmVps, 'нет']])
  assert.equal(
    run('docker', ['exec', id, 'bash', '-ec', '! command -v docker && test ! -d /home/fixture/.local/share/letar']),
    before,
  )
  const saved = JSON.parse(readFileSync(alphaProfile, 'utf8'))
  assert.equal(saved.environment, 'preview')
  assert.equal(saved.ssh.port, ssh.port)
  assert.equal(saved.ssh.identity, ssh.port === 22 ? 'agent' : 'file')
  rmSync(alphaProfile)
  report('cancel before bootstrap', cancelStart, { nonEmptyAnswers: cancelled.nonEmptyAnswers })
  const firstPreview = performance.now()
  const first = await deploy(alpha, alpha.label, alpha.revision, [
    ...alphaPrompts,
    [confirmVps, 'да'],
    [confirmRelease, (match) => match[1]],
  ])
  const alphaBefore = status(alpha.cwd)
  assert.equal(alphaBefore.active.sha, alpha.revision)
  assert.equal(alphaBefore.health, 'healthy')
  report('first bootstrap and HTTP', firstPreview, {
    answers: first.answered,
    nonEmptyAnswers: first.nonEmptyAnswers,
    commands: 1,
    revision: alphaBefore.active.sha,
  })

  const secondPreview = performance.now()
  // Docker уже установлен. Для нового проекта подтверждается только его рабочая область.
  const second = await deploy(beta, beta.label, beta.revision, [
    ...firstPreviewPrompts(id + '-beta', ssh),
    [confirmVps, 'да'],
    [confirmRelease, (match) => match[1]],
  ])
  const betaBefore = second.current
  report('second workspace on ready VPS', secondPreview, {
    revision: betaBefore.active.sha,
    commands: 1,
    nonEmptyAnswers: second.nonEmptyAnswers,
  })
  const cancelReleaseStart = performance.now()
  await terminal(beta.cwd, ['deploy'], [[confirmRelease, 'нет']])
  assert.deepEqual(status(beta.cwd), betaBefore)
  report('cancel release with existing profile', cancelReleaseStart)

  const simultaneous = performance.now()
  const openBoth = () => {
    const seen = new Map()
    const { promise, resolve: ready } = Promise.withResolvers()
    const open = (app, label) =>
      terminal(app.cwd, ['deploy:open'], [], async (url) => {
        seen.set(app.cwd, url)
        if (seen.size === 2) { ready() }
        await Promise.race([
          promise,
          delay(60_000, undefined, { ref: false }).then(() => {
            throw new Error('Второй туннель не открылся.')
          }),
        ])
        assert.equal(new Set(seen.values()).size, 2)
        await assertBody(url, label)
      })
    return Promise.all([open(alpha, alpha.label), open(beta, beta.label)])
  }
  await openBoth()
  report('two simultaneous loopback previews', simultaneous)

  const routing = performance.now()
  const betaDomain = await production(beta, id + '-beta', ssh)
  const betaProduction = status(beta.cwd, '--profile', 'production')
  assert.equal(betaProduction.route.tls, 'verified')
  checkProduction(betaDomain, beta.label)
  const betaData = '/home/fixture/.local/share/letar/' + id + '-beta-production/fixture-state.txt'
  remote('bash', '-ec', 'umask 077; printf %s beta-fixture > "$1"', '--', betaData)
  const betaDigest = remote('sha256sum', betaData)
  const next = performance.now()
  const label = 'Starter gate alpha two'
  const revision = alpha.change(label)
  const revised = await deploy(alpha, label, revision)
  assert.equal(revised.answered, 1)
  assert.equal(revised.current.previous.id, alphaBefore.active.id)
  assert.deepEqual(status(beta.cwd), betaBefore)
  const alphaDomain = await production(alpha, id + '-alpha', ssh)
  const alphaProduction = status(alpha.cwd, '--profile', 'production')
  assert.equal(alphaProduction.active.sha, revision)
  assert.equal(alphaProduction.route.tls, 'verified')
  checkProduction(alphaDomain, label)
  assert.deepEqual(status(beta.cwd, '--profile', 'production'), betaProduction)
  checkProduction(betaDomain, beta.label)
  assert.equal(remote('sha256sum', betaData), betaDigest)
  report('approve only alpha and compare beta', next, { approved: revision, unchanged: betaBefore.active.sha })
  report('verify HTTPS of both routes with the fixture CA', routing, {
    revisions: [revision, betaProduction.active.sha],
  })

  const { testClientHandoff } = await import('./gate-client.mjs')
  const clientIdentity = join(sandbox, 'client-identity')
  run('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', clientIdentity])
  run('docker', ['exec', '-i', id, 'bash', '-ec', 'cat >> /home/fixture/.ssh/authorized_keys'], {
    input: readFileSync(clientIdentity + '.pub'),
  })
  const clientProfile = (cwd, project, ssh, database) =>
    terminal(cwd, ['deploy:init'], profilePrompts(project, ssh, database, clientIdentity))
  const mountPrivate = (path, input) =>
    run(
      'docker',
      ['exec', '-i', id, 'install', '-o', account, '-g', account, '-m', '0600', '/dev/stdin', path],
      { input },
    )
  await testClientHandoff({
    sandbox,
    id,
    alpha,
    nx,
    git,
    bun,
    commit,
    profile: clientProfile,
    ssh,
    terminal,
    status,
    report,
    run,
    remote,
    retry,
    mountPrivate,
  })
  assert.deepEqual(status(beta.cwd), betaBefore)
  assert.equal(remote('sha256sum', betaData), betaDigest)
} finally {
  if (env.SSH_AGENT_PID && env.SSH_AUTH_SOCK === join(sandbox, 'ssh-agent.sock')) {
    run('ssh-agent', ['-k'])
  }
  try {
    docker('rm', '-f', '-v', id)
  } catch {
    // Контейнер может ещё не существовать, если подготовка прервалась.
  }
  try {
    docker('image', 'rm', image)
  } catch {
    // Образ может ещё не существовать, если сборка прервалась.
  }
  const ownImages = docker('image', 'ls', '--format', '{{.Repository}}:{{.Tag}}').split('\n')
    .filter((name) => name.startsWith('letar-' + id + '-'))
  if (ownImages.length) { docker('image', 'rm', ...ownImages) }
  rmSync(sandbox, { recursive: true, force: true })
}
