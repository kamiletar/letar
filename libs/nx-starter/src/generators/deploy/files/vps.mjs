import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { validateProfile } from './profile.mjs'

const minimumKiB = 2 * 1024 * 1024
const fields = [
  'os',
  'osVersion',
  'architecture',
  'systemd',
  'sudo',
  'workspace',
  'workspaceStatus',
  'freeKiB',
  'dockerFreeKiB',
  'docker',
  'dockerAccess',
  'compose',
  'composeProject',
  'port',
]

export function listenPort(value) {
  const port = Number(value ?? 0)
  if (!Number.isInteger(port) || port < 0 || port > 65535 || !/^\d+$/.test(String(value ?? 0))) {
    throw new Error('Порт приложения должен быть целым числом от 0 до 65535.')
  }
  return port
}

export function deploymentPort(profile, requested) {
  const explicit = listenPort(requested)
  if (explicit || profile.environment === 'preview') { return explicit }
  return 32_000 + createHash('sha256').update(profile.projectId).digest().readUInt16BE() % 10_000
}

export function sshArgs(profile, interactive, { forwarding = false } = {}) {
  const { host, user, port, identity, identityFile } = validateProfile(profile).ssh
  const args = [
    '-T',
    '-o',
    forwarding ? 'ClearAllForwardings=no' : 'ClearAllForwardings=yes',
    '-o',
    'ForwardAgent=no',
    '-o',
    'PermitLocalCommand=no',
    '-o',
    'ControlMaster=no',
    '-o',
    'ControlPath=none',
    '-o',
    'UpdateHostKeys=no',
    '-o',
    'ServerAliveInterval=15',
    '-o',
    'ServerAliveCountMax=3',
    '-o',
    'ConnectTimeout=10',
    '-o',
    interactive ? 'StrictHostKeyChecking=ask' : 'StrictHostKeyChecking=yes',
    '-o',
    interactive ? 'BatchMode=no' : 'BatchMode=yes',
    '-p',
    String(port),
    '-l',
    user,
  ]
  if (identity === 'agent') { args.push('-o', 'IdentityFile=none') }
  if (identity === 'file') { args.push('-o', 'IdentitiesOnly=yes', '-i', identityFile) }
  return [...args, '--', host]
}

export function runOpenSsh(args, script) {
  return new Promise((resolve, reject) => {
    const child = spawn('ssh', args, { stdio: ['pipe', 'pipe', 'inherit'] })
    let stdout = ''
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (text) => {
      if (stdout.length + text.length > 65_536) {
        child.kill()
        reject(new Error('SSH вернул слишком много данных для проверки. Проверь стартовые скрипты пользователя.'))
      } else {
        stdout += text
      }
    })
    child.stdin.on('error', () => {
      // При отказе OpenSSH вход закрывается до передачи скрипта. Причина видна через stderr и код выхода.
    })
    child.on(
      'error',
      (error) => reject(new Error('Не удалось запустить OpenSSH. Проверь, что ssh доступен в PATH.', { cause: error })),
    )
    child.on('close', (code) => resolve({ stdout, code }))
    child.stdin.end(script)
  })
}

function extractReport(stdout) {
  const report = /^LETAR_VPS_V1\r?\n([\s\S]+?)^LETAR_VPS_END$/m.exec(stdout.trim().replaceAll('\r\n', '\n'))
  if (!report) { throw new Error('Сервер не вернул полный отчёт проверки VPS.') }
  const entries = report[1].trimEnd().split('\n').map((line) => line.split('\t'))
  const data = Object.fromEntries(entries)
  if (
    entries.length !== fields.length || entries.some((entry) => entry.length !== 2)
    || !fields.every((field) => Object.hasOwn(data, field)) || !/^\d+$/.test(data.freeKiB)
    || !/^\d+$/.test(data.dockerFreeKiB)
  ) {
    throw new Error('Сервер вернул отчёт неизвестного формата.')
  }
  return { ...data, freeKiB: Number(data.freeKiB), dockerFreeKiB: Number(data.dockerFreeKiB) }
}

function composeSupported(value, minor) {
  const version = /^v?(\d+)\.(\d+)(?:\.|$)/.exec(value)
  return Boolean(version && (Number(version[1]) > 2 || Number(version[1]) === 2 && Number(version[2]) >= minor))
}

export function assessHost(check, database = 'none') {
  const issues = []
  const changes = []
  const composeMinor = database === 'none' ? 24 : 30
  if (check.os !== 'ubuntu' || check.osVersion !== '24.04' || check.architecture !== 'x86_64') {
    issues.push('Поддерживается Ubuntu 24.04 amd64. Выбери совместимый VPS.')
  }
  if (check.workspaceStatus !== 'available' && check.workspaceStatus !== 'owned') {
    issues.push(
      'Каталог занят, недоступен для записи или содержит символическую ссылку. Проверь права либо выбери другой ID проекта.',
    )
  }
  if (Math.min(check.freeKiB, check.dockerFreeKiB) < minimumKiB) {
    issues.push('Для первого выпуска требуется 2 ГиБ свободного места для образа и рабочей области.')
  }
  if (!['auto', 'free', 'owned'].includes(check.port)) {
    issues.push(
      'Порт занят или его состояние неизвестно. Укажи свободный порт или выбери 0 для автоматического назначения.',
    )
  }
  if (check.docker === 'missing') {
    changes.push('install-docker')
    if (check.systemd !== 'yes') { issues.push('Для автоматической установки Docker нужна Ubuntu с systemd.') }
  } else if (check.docker !== 'ready') {
    issues.push(
      'Docker установлен, но сервер Docker недоступен. Проверь состояние службы и доступ пользователя к Docker.',
    )
  } else {
    if (!['free', 'owned'].includes(check.composeProject)) {
      issues.push('Имя Compose уже используется другим проектом либо не удалось проверить его доступность.')
    }
    if (check.compose === 'missing') { changes.push('install-compose') }
    else if (!composeSupported(check.compose, composeMinor)) {
      issues.push(`Обнови Docker Compose до версии 2.${composeMinor} или выше.`)
    }
  }
  if (changes.length && check.sudo === 'none') {
    issues.push(
      'Установка требует root или sudo -n. Попроси администратора установить Docker и Compose и выдать доступ к Docker.',
    )
  }
  if (check.workspaceStatus === 'available') { changes.push('create-workspace') }
  return {
    ...check,
    ready: issues.length === 0 && changes.length === 0,
    canBootstrap: issues.length === 0,
    issues,
    changes,
  }
}

export async function inspectVps(value, options = {}, execute = runOpenSsh) {
  const profile = validateProfile(value)
  const project = `${profile.projectId}-${profile.environment}`
  const script = await readFile(new URL('./vps.sh', import.meta.url), 'utf8')
  const changes = options.bootstrap
  const args = [
    ...sshArgs(profile, options.interactive),
    'bash',
    '--noprofile',
    '--norc',
    '-s',
    '--',
    changes ? 'bootstrap' : 'check',
    project,
    String(listenPort(options.port)),
    changes?.includes('install-docker') ? 'install' : 'skip',
    changes?.includes('install-compose') ? 'install' : 'skip',
  ]
  const { code, stdout } = await execute(args, script.replaceAll('\r\n', '\n'))
  if (code === 255) {
    throw new Error(
      'SSH не подключился. Проверь host, порт и права ключа. Для первого входа сверь отпечаток VPS в интерактивном OpenSSH.',
    )
  }
  if (code !== 0) { throw new Error('Проверка или подготовка VPS завершилась ошибкой. Подробности выведены OpenSSH.') }
  return assessHost(extractReport(stdout), profile.database)
}
