import { isIP } from 'node:net'
import { posix, win32 } from 'node:path'

const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
const hostLabel = /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i
const reservedName = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i

export function validateName(value, field) {
  if (typeof value !== 'string' || value.length > 40 || !slug.test(value) || reservedName.test(value)) {
    throw new Error(`${field}: нужно имя до 40 символов из строчных латинских букв, цифр и дефисов.`)
  }
  return value
}

function object(value, fields, label) {
  if (
    !value || typeof value !== 'object' || Array.isArray(value)
    || Object.keys(value).some((key) => !fields.includes(key))
  ) {
    throw new Error(`${label}: неизвестные поля или неверный тип. Пароли и ключи вводятся через OpenSSH.`)
  }
  return value
}

function choice(value, options, field) {
  if (!options.includes(value)) { throw new Error(`${field}: доступно ${options.join(', ')}.`) }
  return value
}

function isHostname(value) {
  return typeof value === 'string' && value.length <= 253 && value.split('.').every((part) => hostLabel.test(part))
}

export function validateProfile(value) {
  const profile = object(
    value,
    ['schemaVersion', 'projectId', 'environment', 'ssh', 'access', 'database', 'databaseName'],
    'Профиль',
  )
  if (profile.schemaVersion !== 1) { throw new Error('Поддерживается профиль schemaVersion 1.') }
  const projectId = validateName(profile.projectId, 'ID проекта')
  const environment = choice(profile.environment, ['preview', 'production'], 'Окружение')
  const ssh = object(profile.ssh, ['host', 'user', 'port', 'identity', 'identityFile'], 'SSH')
  if (typeof ssh.host !== 'string' || !(isIP(ssh.host) || isHostname(ssh.host))) {
    throw new Error('SSH host: нужен домен, IP-адрес или имя из SSH config.')
  }
  if (typeof ssh.user !== 'string' || !/^[a-z_][a-z_0-9-]{0,31}$/.test(ssh.user)) {
    throw new Error('SSH user: нужно имя пользователя сервера.')
  }
  if (!Number.isInteger(ssh.port) || ssh.port < 1 || ssh.port > 65535) {
    throw new Error('SSH port: укажи целое число от 1 до 65535.')
  }
  const identity = choice(ssh.identity, ['agent', 'config', 'file'], 'SSH identity')
  const identityFile = ssh.identityFile
  if (identity === 'file') {
    if (
      typeof identityFile !== 'string' || identityFile.length > 1024 || /[\0\r\n]/.test(identityFile)
      || !(win32.isAbsolute(identityFile) || posix.isAbsolute(identityFile))
    ) {
      throw new Error('SSH identity: укажи абсолютный путь к локальному файлу ключа.')
    }
  } else if (identityFile !== undefined) {
    throw new Error('Путь к ключу используется только в режиме file.')
  }

  const access = object(profile.access, ['mode', 'domain', 'proxy', 'tls', 'publicIp'], 'Доступ')
  const mode = choice(access.mode, environment === 'production' ? ['domain'] : ['tunnel'], 'Доступ')
  const proxy = choice(access.proxy, mode === 'tunnel' ? ['none'] : ['managed', 'external'], 'Прокси')
  const tls = mode === 'domain'
    ? choice(access.tls ?? 'public', proxy === 'managed' ? ['public', 'internal'] : ['public'], 'TLS')
    : undefined
  const publicIp = access.publicIp
  if (mode === 'domain') {
    if (!isHostname(access.domain) || !access.domain.includes('.') || isIP(access.domain)) {
      throw new Error('Домен: укажи полное доменное имя без схемы URL, порта или пути.')
    }
    if (tls === 'internal' && !access.domain.toLowerCase().endsWith('.test')) {
      throw new Error('Внутренний TLS поддерживается для тестовых доменов .test.')
    }
    if (publicIp !== undefined && (proxy !== 'managed' || tls !== 'public' || isIP(publicIp) !== 4)) {
      throw new Error('Публичный IPv4 используется с управляемым прокси и публичным TLS.')
    }
  } else if (access.domain !== undefined || access.tls !== undefined || publicIp !== undefined) {
    throw new Error('В режиме tunnel домен и настройки TLS не используются.')
  }
  const database = choice(
    { postgres: 'postgres-compose', external: 'postgres-external' }[profile.database] ?? profile.database,
    ['none', 'postgres-compose', 'postgres-external'],
    'База данных',
  )
  const databaseName = database === 'postgres-compose' ? 'letar' : profile.databaseName
  if (
    database === 'postgres-external'
    && (typeof databaseName !== 'string' || !/^[a-z][a-z0-9_]{0,62}$/.test(databaseName))
  ) {
    throw new Error('Внешняя БД: укажи имя базы из строчных латинских букв, цифр и подчёркиваний.')
  }
  if (profile.databaseName !== undefined && (database === 'none' || profile.databaseName !== databaseName)) {
    throw new Error('Имя управляемой базы PostgreSQL задаётся автоматически.')
  }
  return {
    schemaVersion: 1,
    projectId,
    environment,
    ssh: { host: ssh.host, user: ssh.user, port: ssh.port, identity, ...(identity === 'file' ? { identityFile } : {}) },
    access: {
      mode,
      proxy,
      ...(mode === 'domain' ? { domain: access.domain.toLowerCase(), tls } : {}),
      ...(publicIp === undefined ? {} : { publicIp }),
    },
    database,
    ...(databaseName !== undefined ? { databaseName } : {}),
  }
}

export function planDeployment(app, value) {
  const profile = validateProfile(value)
  const { host, user, port, identity } = profile.ssh
  return {
    schemaVersion: profile.schemaVersion,
    application: app,
    projectId: profile.projectId,
    environment: profile.environment,
    composeProject: `${profile.projectId}-${profile.environment}`,
    ssh: { host, user, port, identity },
    access: profile.access,
    database: profile.database,
    ...(profile.databaseName !== undefined ? { databaseName: profile.databaseName, databaseMajor: 17 } : {}),
    steps: [
      'ssh-preflight',
      'build-image',
      'upload-image',
      ...(profile.database === 'none' ? [] : ['prepare-database', 'backup-database', 'migrate-database']),
      'start-compose',
      ...(profile.access.mode === 'domain' ? ['verify-domain'] : ['open-ssh-tunnel']),
      'check-health',
    ],
  }
}

export async function collectProfile(ask, projectId, previous, defaultEnvironment = 'preview', quickPreview = false) {
  async function answer(label, suggested) {
    return (await ask(label, suggested)).trim() || suggested
  }

  const hostLabel = 'SSH host, IP или alias'
  const userLabel = 'SSH user'
  const connection = quickPreview
    ? { host: await answer(hostLabel, ''), user: await answer(userLabel, 'ubuntu') }
    : undefined
  if (connection && (await answer('Изменить параметры превью? Введи «да»', 'нет')).toLowerCase() !== 'да') {
    return validateProfile({
      schemaVersion: 1,
      projectId,
      environment: 'preview',
      ssh: { ...connection, port: 22, identity: 'agent' },
      access: { mode: 'tunnel', proxy: 'none' },
      database: 'none',
    })
  }
  const project = await answer('ID проекта', previous?.projectId ?? projectId)
  const environment = quickPreview
    ? 'preview'
    : await answer('Окружение (preview / production)', previous?.environment ?? defaultEnvironment)
  const host = connection?.host ?? await answer(hostLabel, previous?.ssh.host ?? '')
  const user = connection?.user ?? await answer(userLabel, previous?.ssh.user ?? 'ubuntu')
  const port = Number(await answer('SSH port', String(previous?.ssh.port ?? 22)))
  const identity = await answer('SSH identity (agent / config / file)', previous?.ssh.identity ?? 'agent')
  const identityFile = identity === 'file'
    ? await answer('Путь к файлу SSH identity', previous?.ssh.identityFile ?? '')
    : undefined
  const mode = environment === 'production' ? 'domain' : 'tunnel'
  const access = { mode, proxy: 'none' }
  if (mode === 'domain') {
    access.domain = await answer('Домен', previous?.access.domain ?? '')
    access.proxy = await answer(
      'Прокси (managed / external)',
      previous?.access.mode === 'domain' ? previous.access.proxy : 'managed',
    )
    if (access.proxy === 'managed') {
      access.tls = await answer('TLS (public / internal для .test)', previous?.access.tls ?? 'public')
      if (access.tls === 'public') {
        access.publicIp = await answer(
          'Публичный IPv4 VPS',
          previous?.access.publicIp ?? (isIP(host) === 4 ? host : ''),
        )
      }
    }
  }
  const database = await answer(
    'База (none / postgres-compose / postgres-external)',
    previous?.database ?? 'none',
  )
  const databaseName = ['external', 'postgres-external'].includes(database)
    ? await answer('Имя внешней базы', previous?.databaseName ?? '')
    : undefined
  return validateProfile({
    schemaVersion: 1,
    projectId: project,
    environment,
    ssh: { host, user, port, identity, ...(identity === 'file' ? { identityFile } : {}) },
    access,
    database,
    databaseName,
  })
}
