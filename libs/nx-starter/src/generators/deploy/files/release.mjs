import { execFile, spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { planDeployment, validateProfile } from './profile.mjs'
import { listenPort, sshArgs } from './vps.mjs'

const execute = promisify(execFile)
const digest = /^[0-9a-f]{64}$/
const imageDigest = /^sha256:[0-9a-f]{64}$/
const gitRevision = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/
const shellWord = (value) => "'" + value.replaceAll("'", "'\\''") + "'"

async function command(program, args, cwd) {
  const { stdout } = await execute(program, args, { cwd, windowsHide: true })
  return stdout.trim()
}

function streamCommand(program, args, input, cwd, quiet = false) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, { cwd, stdio: [input ? 'pipe' : 'ignore', 'pipe', 'inherit'] })
    let stdout = ''
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (text) => {
      if (!quiet) {
        process.stdout.write(text)
      } else if (stdout.length + text.length <= 65_536) {
        stdout += text
      } else {
        child.kill()
        reject(new Error('Ответ команды превысил допустимый размер.'))
      }
    })
    child.on('error', reject)
    if (input) {
      const file = createReadStream(input)
      file.on('error', (error) => {
        child.kill()
        reject(error)
      })
      child.stdin.on('error', () => {
        file.destroy()
      })
      child.on('close', () => {
        file.destroy()
      })
      file.pipe(child.stdin)
    }
    child.on('close', (code) => resolve({ code, stdout }))
  })
}

async function run(program, args, cwd) {
  const result = await streamCommand(program, args, undefined, cwd)
  if (result.code !== 0) { throw new Error(`${program} завершился с кодом ${result.code}.`) }
}

async function sha256File(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) { hash.update(chunk) }
  return hash.digest('hex')
}

export async function sourceState(root) {
  try {
    const [sha, changes, top] = await Promise.all([
      command('git', ['rev-parse', '--verify', 'HEAD'], root),
      command('git', ['status', '--porcelain', '--untracked-files=all'], root),
      command('git', ['rev-parse', '--show-toplevel'], root),
    ])
    if (gitRevision.test(sha) && !changes && await realpath(root) === await realpath(top)) { return sha }
  } catch {
    // Репозиторий и чистый Git SHA требуются для production. Preview допускает локальные файлы.
  }
  return undefined
}

function deployment(manifest, value) {
  const profile = validateProfile(value)
  if (
    manifest.schemaVersion !== 1 || manifest.dockerfile !== 'deploy/Dockerfile'
    || manifest.compose !== 'deploy/compose.yaml'
  ) {
    throw new Error('Проверь манифест генератора деплоя.')
  }
  return planDeployment(manifest.project, profile)
}

export function releaseIdentity(source, imageId, composeHash, port, database = []) {
  if (
    !gitRevision.test(source) && !/^local-[0-9a-f]{64}$/.test(source) || !imageDigest.test(imageId)
    || !digest.test(composeHash)
  ) {
    throw new Error('Недопустимые метаданные ревизии или Docker-образа.')
  }
  const values = [source, imageId, composeHash, listenPort(port), ...database]
  return createHash('sha256').update(JSON.stringify(values)).digest('hex')
}

export async function withLocalRelease(root, manifest, profile, options, takeRelease) {
  const plan = deployment(manifest, profile)
  const database = plan.database === 'none' ? [] : [
    plan.database,
    plan.databaseName,
    plan.composeProject,
    plan.ssh.host,
    plan.ssh.port,
    plan.ssh.user,
    options.schemaCompatible ?? '-',
  ]
  const configuredSha = await sourceState(root)
  if (plan.environment === 'production' && !configuredSha) {
    throw new Error('Production требует чистый Git checkout и зафиксированный исходный SHA.')
  }
  const staging = await mkdtemp(join(tmpdir(), 'letar-release-'))
  const temporaryTag = 'letar-build:' + randomUUID()
  let temporaryImage = false
  try {
    let context = root
    if (configuredSha) {
      const snapshot = join(staging, 'snapshot.tar')
      context = join(staging, 'source')
      await mkdir(context)
      await command('git', ['archive', '--format=tar', '--output', snapshot, configuredSha], root)
      await command('tar', ['-xf', snapshot, '-C', context], staging)
    }
    const compose = join(context, manifest.compose)
    const composeHash = await sha256File(compose)
    // Временная аттестация сборщика меняет ID OCI-индекса даже при одинаковых слоях.
    await run(
      'docker',
      [
        'build',
        '--platform',
        'linux/amd64',
        '--provenance=false',
        '--tag',
        temporaryTag,
        '-f',
        manifest.dockerfile,
        '.',
      ],
      context,
    )
    temporaryImage = true
    const [imageId, platform] = (await command(
      'docker',
      ['image', 'inspect', '--format', '{{.Id}} {{.Os}}/{{.Architecture}}', temporaryTag],
      context,
    )).split(' ')
    if (!imageDigest.test(imageId) || platform !== 'linux/amd64') {
      throw new Error('Сборка не вернула linux/amd64 образ.')
    }
    const details = await command('docker', [
      'image',
      'inspect',
      '--format',
      '{{.Os}}/{{.Architecture}} {{json .RootFS.Layers}} {{json .Config}}',
      temporaryTag,
    ], context)
    const imageSignature = createHash('sha256').update(details).digest('hex')
    const source = configuredSha ?? 'local-' + imageId.slice(7)
    const port = listenPort(options.port)
    const id = releaseIdentity(source, imageId, composeHash, port, database)
    const tag = `letar-${plan.composeProject}:${imageId.slice(7)}`
    await command('docker', ['image', 'tag', imageId, tag], context)
    await copyFile(compose, join(staging, 'compose.yaml'))
    if (await sha256File(join(staging, 'compose.yaml')) !== composeHash) {
      throw new Error('Compose изменился во время сборки. Запусти выпуск повторно.')
    }
    const release = { id, source, imageId, imageSignature, tag, port, plan }
    return await takeRelease(release, async () => {
      await command('docker', ['image', 'save', '--output', join(staging, 'image.tar'), tag], context)
      const archive = join(staging, 'bundle.tar')
      await command('tar', ['-cf', archive, 'compose.yaml', 'image.tar'], staging)
      return { file: archive, sha: await sha256File(archive) }
    })
  } finally {
    if (temporaryImage) { await command('docker', ['image', 'rm', temporaryTag], root).catch(() => undefined) }
    // staging создан этим вызовом mkdtemp внутри системного каталога временных файлов.
    await rm(staging, { recursive: true, force: true })
  }
}

export function parseReleaseStatus(stdout) {
  const payload = /^LETAR_RELEASE_V1\n([\s\S]+?)^LETAR_RELEASE_END$/m.exec(stdout.trim().replaceAll('\r\n', '\n'))
  if (!payload) { throw new Error('VPS не вернул полный статус релиза.') }
  const pairs = payload[1].trimEnd().split('\n').map((line) => line.split('\t'))
  const fields = Object.fromEntries(pairs)
  if (
    ![9, 12].includes(pairs.length) || pairs.some((pair) => pair.length !== 2)
    || ![
      'active',
      'activeSha',
      'activeImage',
      'previous',
      'previousSha',
      'previousImage',
      'updatedAt',
      'health',
      'address',
    ].every(
      (field) => Object.hasOwn(fields, field),
    )
  ) {
    throw new Error('Неизвестный формат состояния релиза.')
  }
  if (pairs.length === 12 && !['dbPhase', 'dbRelease', 'dbBackup'].every((key) => Object.hasOwn(fields, key))) {
    throw new Error('VPS не вернул полное состояние PostgreSQL.')
  }
  return {
    active: fields.active === '-' ? null : { id: fields.active, sha: fields.activeSha, imageId: fields.activeImage },
    previous: fields.previous === '-'
      ? null
      : { id: fields.previous, sha: fields.previousSha, imageId: fields.previousImage },
    updatedAt: fields.updatedAt === '-' ? null : fields.updatedAt,
    health: fields.health,
    address: fields.address === '-' ? null : fields.address,
    ...(fields.dbPhase === undefined ? {} : {
      database: {
        phase: fields.dbPhase,
        release: fields.dbRelease === '-' ? null : fields.dbRelease,
        backupSha256: fields.dbBackup === '-' ? null : fields.dbBackup,
      },
    }),
  }
}

export async function runRelease(manifest, profile, options, action, data, exec = streamCommand) {
  const plan = deployment(manifest, profile)
  const ingress = ['route-plan', 'route-apply'].includes(action)
  if (!ingress && !['apply', 'status', 'rollback'].includes(action)) {
    throw new Error(
      'Неизвестная операция выпуска.',
    )
  }
  if (ingress && plan.environment !== 'production') { throw new Error('Для домена выбери production-профиль.') }
  const [runner, database] = await Promise.all(
    ['release.sh', 'database.sh'].map((file) => readFile(new URL(file, import.meta.url), 'utf8')),
  )
  const routing = ingress ? await readFile(new URL('./ingress.sh', import.meta.url), 'utf8') : ''
  const script = runner.replace('# DATABASE_FUNCTIONS', () => database)
    .replace('# INGRESS_FUNCTIONS', () => routing)
    .replaceAll('\r\n', '\n')
  const remote = ['bash', '--noprofile', '--norc', '-c', shellWord(script), '--', action, plan.composeProject]
  if (action === 'apply') {
    if (
      !digest.test(data.id) || !digest.test(data.archive.sha) || !imageDigest.test(data.imageId)
      || !digest.test(data.imageSignature)
    ) {
      throw new Error('Некорректный архив релиза.')
    }
    remote.push(
      data.id,
      shellWord(data.source),
      data.imageId,
      String(listenPort(data.port)),
      data.archive.sha,
      data.imageSignature,
    )
  }
  if (action === 'rollback') {
    if (!digest.test(data.active.id) || !digest.test(data.previous.id)) { throw new Error('Некорректный план отката.') }
    remote.push(data.active.id, data.previous.id)
  }
  if (plan.database !== 'none' || ingress) {
    const compatible = options.schemaCompatible ?? '-'
    if (compatible !== '-' && !digest.test(compatible)) { throw new Error('Некорректный ID совместимого релиза.') }
    while (remote.length < 14) { remote.push('-') }
    remote.push(plan.database, plan.databaseName ?? '-', compatible, plan.environment)
  }
  if (ingress) {
    const approval = data?.confirmation ?? '-'
    if (action === 'route-apply' && !digest.test(approval)) { throw new Error('Некорректный ID плана маршрута.') }
    remote.push(plan.access.domain, plan.access.proxy, plan.access.tls, approval)
  }
  let result
  if (ingress) {
    // Маршрутизация не передаёт архив, поэтому скрипт можно подать через stdin и не упереться в лимит Windows argv.
    const workspace = await mkdtemp(join(tmpdir(), 'letar-ingress-'))
    const file = join(workspace, 'ingress.sh')
    try {
      await writeFile(file, script, { mode: 0o600 })
      remote.splice(3, 2, '-s')
      result = await exec('ssh', [...sshArgs(profile, options.interactive), remote.join(' ')], file, undefined, true)
    } finally {
      await rm(file, { force: true })
      await rmdir(workspace)
    }
  } else {
    const args = [...sshArgs(profile, options.interactive), remote.join(' ')]
    result = await exec('ssh', args, action === 'apply' ? data.archive.file : undefined, undefined, true)
  }
  if (result.code === 255) { throw new Error('SSH-соединение прервано. Проверь deploy:status перед повтором.') }
  if (result.code !== 0) { throw new Error('Операция на VPS завершилась ошибкой. Проверь deploy:status.') }
  return ingress ? parseRouteStatus(result.stdout) : parseReleaseStatus(result.stdout)
}

function parseRouteStatus(stdout) {
  const payload =
    /^LETAR_ROUTE_V1\nstate\t([a-z-]+)\nid\t(-|[0-9a-f]{64})\nport\t(-|[1-9][0-9]{0,4})\nrevision\t(-|[0-9a-f]{64})\ntls\t(-|verified|unverified)\nLETAR_ROUTE_END$/m
      .exec(stdout.trim().replaceAll('\r\n', '\n'))
  if (!payload) { throw new Error('VPS не вернул полный статус маршрута.') }
  const [, state, id, port, revision, tls] = payload
  return {
    state,
    id: id === '-' ? null : id,
    upstream: port === '-' ? null : `http://127.0.0.1:${listenPort(port)}`,
    revision: revision === '-' ? null : revision,
    tls,
  }
}
