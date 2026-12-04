import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, mkdtemp, open, readFile, realpath, rename, rm, rmdir, stat, statfs, writeFile } from 'node:fs/promises'
import { isIP } from 'node:net'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual, promisify } from 'node:util'

const execute = promisify(execFile)
const repository = fileURLToPath(new URL('../..', import.meta.url))
const digestPattern = /^[0-9a-f]{64}$/
const identifier = /^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/
const snapshotPattern = /^[0-9a-f]{8}-[0-9a-f]{8}-[0-9]+$/i
const asSql = (value) => "'" + value.replaceAll("'", "''") + "'"
const modes = { mode: 0o600, flag: 'wx' }
const elapsed = (started) => Math.round(performance.now() - started) / 1000

function name(value, label) {
  if (typeof value !== 'string' || !identifier.test(value)) {
    throw new Error(label + ' должно быть простым идентификатором.')
  }
  return value
}

function connection(service, database) {
  const selected = name(service, 'Имя сервиса PostgreSQL')
  return 'service=' + selected + (database ? ' dbname=' + name(database, 'Имя базы') : '')
}

function environment() {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) =>
      !/^PG/i.test(key) || /^PG(SERVICEFILE|SYSCONFDIR|PASSFILE|SSLROOTCERT|SSLCERT|SSLKEY)$/i.test(key)
    ),
  )
  return { ...env, PGCONNECT_TIMEOUT: '8', PGCLIENTENCODING: 'UTF8', LC_ALL: 'C' }
}

async function pg(tool, args, phase) {
  try {
    const { stdout } = await execute(tool, args, { env: environment(), windowsHide: true, maxBuffer: 8 * 1024 * 1024 })
    return stdout.trim()
  } catch {
    throw new Error(phase + ': ' + tool + ' завершился ошибкой. Проверь доступ, настройки сервиса и журнал PostgreSQL.')
  }
}

async function sql(target, query, phase) {
  return pg('psql', ['-XqAtw', '-v', 'ON_ERROR_STOP=1', '-d', target, '-c', query], phase)
}

async function clientVersion() {
  for (const tool of ['psql', 'pg_dump', 'pg_restore', 'createdb']) {
    if (!/\(PostgreSQL\) 17(?:\D|$)/.test(await pg(tool, ['--version'], 'Версия клиента'))) {
      throw new Error('Для переноса нужны клиентские утилиты PostgreSQL 17.')
    }
  }
}

function selectedChecks(value) {
  const qualified = (item) => {
    if (!item || typeof item !== 'object') { throw new Error('Укажи schema и table для каждой проверки.') }
    return { schema: name(item.schema, 'Имя схемы'), table: name(item.table, 'Имя таблицы') }
  }
  if (!Array.isArray(value?.tables) || !value.tables.length || value.tables.length > 20 || !value.migrationHistory) {
    throw new Error('Укажи от одной до 20 таблиц и migrationHistory.')
  }
  const tables = value.tables.map(qualified)
  if (new Set(tables.map(({ schema, table }) => schema + '.' + table)).size !== tables.length) {
    throw new Error('Таблицы для проверки должны отличаться.')
  }
  return { tables, migrationHistory: qualified(value.migrationHistory) }
}

function reportQuery(checks) {
  const relation = ({ schema, table }) => '"' + schema + '"."' + table + '"'
  const counts = checks.tables.map((table) => '(SELECT count(*)::text FROM ' + relation(table) + ')')
  return "json_build_object('counts', json_build_array(" + counts.join(',') + '), '
    + "'migrationHistory', (SELECT md5(coalesce(string_agg(entry::text, E'\\n' ORDER BY entry::text COLLATE \"C\"), ''))"
    + ' FROM ' + relation(checks.migrationHistory)
    + ' AS migration_row CROSS JOIN LATERAL (SELECT row_to_json(migration_row) AS entry) AS serialized))'
}

const metadataQuery = String.raw`
  SELECT json_build_object(
    'name', current_database(),
    'major', current_setting('server_version_num')::int / 10000,
    'encoding', pg_encoding_to_char(encoding),
    'lcCollate', datcollate, 'lcCtype', datctype,
    'localeProvider', datlocprovider,
    'icuLocale', coalesce(to_jsonb(d)->>'datlocale', to_jsonb(d)->>'daticulocale'),
    'bytes', pg_database_size(current_database())::text,
    'extensions', (SELECT coalesce(json_agg(json_build_object(
      'name', extname, 'version', extversion, 'schema', nspname
    ) ORDER BY extname), '[]') FROM pg_extension JOIN pg_namespace n ON n.oid = extnamespace),
    'checks', CHECKS,
    'snapshot', SNAPSHOT
  ) FROM pg_database d WHERE datname=current_database()`

async function snapshotSource(source, checks, useSnapshot) {
  const child = spawn('psql', ['-XqAtw', '-v', 'ON_ERROR_STOP=1', '-d', source], {
    env: environment(),
    stdio: ['pipe', 'pipe', 'ignore'],
    windowsHide: true,
  })
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity })
  const done = new Promise((resolveExit) => {
    child.once('error', () => resolveExit(1))
    child.once('close', (code) => resolveExit(code))
  })
  child.stdin.on('error', () => {})
  const timeout = setTimeout(() => child.kill(), 30_000)
  try {
    const query = metadataQuery.replace('CHECKS', reportQuery(checks)).replace('SNAPSHOT', 'pg_export_snapshot()')
    child.stdin.write("SET TIME ZONE 'UTC';\nBEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;\n" + query + ';\n')
    const first = await lines[Symbol.asyncIterator]().next()
    clearTimeout(timeout)
    if (first.done) { throw new Error('Не удалось проверить источник и открыть согласованный снимок PostgreSQL.') }
    const metadata = JSON.parse(first.value)
    if (!snapshotPattern.test(metadata.snapshot)) {
      throw new Error('PostgreSQL вернул неверный идентификатор снимка.')
    }
    return await useSnapshot(metadata)
  } finally {
    clearTimeout(timeout)
    lines.close()
    child.stdin.end('ROLLBACK;\n')
    await done
  }
}

async function sha256(file) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) { hash.update(chunk) }
  return hash.digest('hex')
}

async function privatePath(requested) {
  if (!requested) { throw new Error('Укажи путь в приватном каталоге.') }
  const absolute = resolve(requested)
  const parent = await realpath(dirname(absolute))
  const output = join(parent, basename(absolute))
  const local = relative(await realpath(repository), output).replaceAll('\\', '/')
  if (!isAbsolute(local) && !local.startsWith('../') && !local.startsWith('.claude/artifacts/')) {
    throw new Error('Закрытые артефакты и отчёты храни вне репозитория или в .claude/artifacts/.')
  }
  return output
}

async function requireNewFile(path) {
  const existing = await lstat(path).catch((error) => {
    if (error.code !== 'ENOENT') { throw error }
  })
  if (existing) { throw new Error('Каталог назначения уже существует. Выбери новый путь.') }
}

function checkedMetadata(database) {
  if (![15, 16, 17].includes(database?.major) || database.encoding !== 'UTF8') {
    throw new Error('Источник должен использовать PostgreSQL 15–17 и UTF8.')
  }
  if (!['c', 'i'].includes(database.localeProvider) || database.localeProvider === 'i' && !database.icuLocale) {
    throw new Error('Провайдер локали источника требует ручной подготовки.')
  }
  if (!/^[0-9]+$/.test(database.bytes) || !Array.isArray(database.extensions)) {
    throw new Error('Метаданные источника повреждены.')
  }
  return database
}

export async function makeDatabaseBundle({ service, output, checks, sourceRevision }) {
  const started = performance.now()
  const ownerChecks = selectedChecks(checks)
  if (!/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(sourceRevision ?? '')) {
    throw new Error('Укажи полный Git SHA передаваемого приложения.')
  }
  const source = connection(service)
  await clientVersion()
  const target = await privatePath(output)
  await requireNewFile(target)
  const staging = await mkdtemp(join(dirname(target), '.letar-db-bundle-'))
  const dump = join(staging, 'database.dump')
  const manifest = join(staging, 'bundle.json')
  try {
    await snapshotSource(source, ownerChecks, async ({ snapshot, ...raw }) => {
      const database = checkedMetadata(raw)
      const { bsize, bavail } = await statfs(staging, { bigint: true })
      if (bsize * bavail < BigInt(database.bytes) + 32n * 1024n ** 2n) {
        throw new Error('В каталоге закрытого пакета мало места для копии.')
      }
      await writeFile(dump, '', modes)
      await pg('pg_dump', [
        '-w',
        '-Fc',
        '--lock-wait-timeout=5000',
        '--snapshot',
        snapshot,
        '-f',
        dump,
        '-d',
        source,
      ], 'Снимок источника')
      await pg('pg_restore', ['--file', process.platform === 'win32' ? 'NUL' : '/dev/null', dump], 'Чтение архива')
      await writeFile(
        manifest,
        JSON.stringify(
          {
            schemaVersion: 1,
            sourceRevision,
            source: database,
            checks: ownerChecks,
            archive: { sha256: await sha256(dump), bytes: (await stat(dump)).size },
            snapshotSeconds: elapsed(started),
          },
          null,
          2,
        ) + '\n',
        modes,
      )
    })
    await requireNewFile(target)
    await rename(staging, target)
  } finally {
    await rm(dump, { force: true })
    await rm(manifest, { force: true })
    await rmdir(staging).catch((error) => {
      if (error.code !== 'ENOENT') { throw error }
    })
  }
  return { status: 'snapshot-ready', snapshotSeconds: elapsed(started) }
}

async function loadBundle(directory, expected) {
  if (!digestPattern.test(expected ?? '')) { throw new Error('Укажи доверенный SHA-256 копии из отдельного канала.') }
  const resolved = await realpath(directory)
  const manifest = join(resolved, 'bundle.json')
  const dump = join(resolved, 'database.dump')
  const [stamp, archive] = await Promise.all([lstat(manifest), lstat(dump)])
  if (!stamp.isFile() || !archive.isFile() || stamp.size > 65_536) {
    throw new Error('Нужны обычные файлы bundle.json и database.dump.')
  }
  const bundle = JSON.parse(await readFile(manifest, 'utf8'))
  if (
    bundle.schemaVersion !== 1 || bundle.archive?.sha256 !== expected || bundle.archive?.bytes !== archive.size
    || await sha256(dump) !== expected
  ) { throw new Error('Манифест или SHA-256 архива не совпал с согласованным пакетом.') }
  checkedMetadata(bundle.source)
  bundle.checks = selectedChecks(bundle.checks)
  await pg('pg_restore', ['--list', dump], 'Структура архива')
  return { bundle, dump }
}

async function inspectTarget(options, bundle) {
  const service = connection(options.service)
  const database = name(options.database, 'Имя новой базы')
  const owner = name(options.owner, 'Роль владельца')
  if (!/^[0-9]+$/.test(options.freeBytes ?? '')) {
    throw new Error('Укажи свободное место целевого хранилища в байтах.')
  }
  const requiredBytes = BigInt(bundle.source.bytes) * 2n + 64n * 1024n ** 2n
  if (BigInt(options.freeBytes) < requiredBytes) { throw new Error('Недостаточно места в целевом хранилище.') }
  const json = await sql(
    service,
    'SELECT json_build_object('
      + "'major', current_setting('server_version_num')::int / 10000, "
      + "'address', host(inet_server_addr()), 'port', inet_server_port(), 'maintenance', current_database(), "
      + "'exists', EXISTS(SELECT 1 FROM pg_database WHERE datname=" + asSql(database) + '), '
      + "'canCreate', EXISTS(SELECT 1 FROM pg_roles WHERE rolname=current_user AND (rolcreatedb OR rolsuper)), "
      + "'owner', (SELECT json_build_object('login', rolcanlogin, 'superuser', rolsuper, "
      + "'canAssume', pg_has_role(current_user, oid, 'SET')) FROM pg_roles WHERE rolname=" + asSql(owner) + '), '
      + "'extensionVersions', (SELECT coalesce(json_agg(json_build_array(name, version)), '[]') "
      + "FROM pg_available_extension_versions WHERE trusted OR name='plpgsql'))",
    'Целевой кластер',
  )
  const target = JSON.parse(json)
  if (target.major !== 17) { throw new Error('Новый VPS должен использовать PostgreSQL 17.') }
  if (target.exists || target.maintenance === database) {
    throw new Error('Целевая база уже существует. Выбери новое имя для восстановления.')
  }
  if (!target.canCreate || !target.owner?.login || target.owner.superuser || !target.owner.canAssume) {
    throw new Error(
      'Нужны право CREATEDB и отдельная роль владельца с LOGIN. Роль администратора должна иметь SET ROLE.',
    )
  }
  const allowed = new Set(target.extensionVersions.map(([extension, version]) => extension + '@' + version))
  if (bundle.source.extensions.some(({ name, version }) => !allowed.has(name + '@' + version))) {
    throw new Error('Нужные версии расширений PostgreSQL недоступны роли владельца. Подготовь расширения отдельно.')
  }
  const address = isIP(target.address) ? ' hostaddr=' + target.address + ' port=' + target.port : ''
  return {
    service,
    address,
    database,
    owner,
    maintenance: target.maintenance,
    major: target.major,
    sourceRevision: bundle.sourceRevision,
    requiredBytes: String(requiredBytes),
  }
}

function localeOptions(source) {
  const options = ['--encoding=UTF8', '--lc-collate=' + source.lcCollate, '--lc-ctype=' + source.lcCtype]
  if (source.localeProvider === 'i') {
    return [...options, '--locale-provider=icu', '--icu-locale=' + source.icuLocale]
  }
  return [...options, '--locale-provider=libc']
}

export async function restoreDatabase(options, apply) {
  const began = performance.now()
  await clientVersion()
  const { bundle, dump } = await loadBundle(options.bundle, options.expectedSha256)
  const destination = await inspectTarget(options, bundle)
  const report = {
    schemaVersion: 1,
    state: 'planned',
    archiveSha256: bundle.archive.sha256,
    sourceRevision: bundle.sourceRevision,
    snapshotSeconds: bundle.snapshotSeconds,
    target: {
      database: destination.database,
      owner: destination.owner,
      maintenance: destination.maintenance,
      version: destination.major,
      requiredBytes: destination.requiredBytes,
      reportedFreeBytes: String(options.freeBytes),
    },
    databaseCreated: false,
  }
  if (!apply) { return report }
  const reportPath = await privatePath(options.report)
  const receipt = await open(reportPath, 'wx', 0o600)
  try {
    await pg('createdb', [
      '--no-password',
      '--maintenance-db=' + destination.service + destination.address,
      '--template=template0',
      '--owner=' + destination.owner,
      ...localeOptions(bundle.source),
      '--',
      destination.database,
    ], 'Создание новой базы')
    report.databaseCreated = true
    const newDb = connection(options.service, destination.database) + destination.address
    await pg('pg_restore', [
      '--no-password',
      '--no-owner',
      '--no-privileges',
      '--exit-on-error',
      '--single-transaction',
      '--role=' + destination.owner,
      '-d',
      newDb,
      dump,
    ], 'Восстановление')
    const verification = metadataQuery.replace('CHECKS', reportQuery(bundle.checks)).replace('SNAPSHOT', 'NULL')
    const restored = JSON.parse(
      await sql(
        newDb,
        "SET TIME ZONE 'UTC'; SET ROLE \"" + destination.owner + '"; ' + verification,
        'Проверка восстановленной базы',
      ),
    )
    report.checks = restored.checks
    if (
      !isDeepStrictEqual(restored.checks, bundle.source.checks)
      || !isDeepStrictEqual(restored.extensions, bundle.source.extensions)
      || ['encoding', 'lcCollate', 'lcCtype', 'localeProvider', 'icuLocale'].some((key) =>
        restored[key] !== bundle.source[key]
      )
    ) { throw new Error('Счётчики, история миграций, локаль или расширения после восстановления отличаются.') }
    report.state = 'verified'
    return { status: 'restored', snapshotSeconds: report.snapshotSeconds, restoreSeconds: elapsed(began) }
  } catch (error) {
    report.state = 'failed'
    report.issue = error instanceof SyntaxError ? 'Неверный формат отчёта PostgreSQL.' : error.message
    throw new Error(report.issue + ' Проверь приватный отчёт и при повторе выбери новое имя базы.')
  } finally {
    report.restoreSeconds = elapsed(began)
    await receipt.writeFile(JSON.stringify(report, null, 2) + '\n')
    await receipt.close()
  }
}
