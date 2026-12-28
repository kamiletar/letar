import { randomBytes } from 'node:crypto'
import { third } from './plan.mjs'

export function needsPostgres(name) {
  return third.includes(name) || ['aboi', 'dashboard', 'flora', 'studio', 'time'].includes(name)
}

export function schemaRecipe(name) {
  if (!needsPostgres(name)) { throw Error('Неизвестный профиль PostgreSQL') }
  const schema = name === 'driving-school' ? 'libs/driving-school-db' : 'apps/' + name
  return [
    'FROM compiler AS ddl',
    'RUN --network=none CHECKPOINT_DISABLE=1 DATABASE_URL=postgresql://test:test@127.0.0.1:1/test prisma migrate diff --config apps/'
    + name + '/prisma.config.ts --from-empty --to-schema ' + schema
    + '/src/generated/schema.prisma --script --output /init.sql && test -s /init.sql',
    'FROM scratch AS database',
    'COPY --from=ddl /init.sql /init.sql',
  ].join('\n')
}

// Только новая БД в tmpfs. URL и идентификатор контейнера не принимаются снаружи.
export function withPostgres(docker, sql, row, check) {
  const postgres = row.name === 'flora' ? 'postgis/postgis:16-3.5-alpine' : 'postgres:17-alpine'
  if (!docker('image', 'ls', '--quiet', postgres)) { docker('pull', postgres) }
  const password = randomBytes(24).toString('hex')
  const id = docker(
    'run',
    '-d',
    '--pull=never',
    '--network',
    'none',
    '--tmpfs',
    '/var/lib/postgresql/data:rw,nosuid,nodev,noexec,size=512m',
    '-e',
    'POSTGRES_PASSWORD=' + randomBytes(24).toString('hex'),
    '-e',
    'POSTGRES_DB=smoke',
    '-e',
    'POSTGRES_INITDB_ARGS=--auth-host=scram-sha-256',
    postgres,
    '-c',
    'listen_addresses=127.0.0.1',
  )
  const exec = (...args) => docker('exec', id, ...args)
  const query = (statement, database = 'smoke') =>
    exec('psql', '-XAt', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', database, '-c', statement)
  try {
    // Временный сервер инициализации слушает только Unix-сокет.
    exec(
      'sh',
      '-ec',
      'for i in $(seq 1 60); do pg_isready -q -h 127.0.0.1 -U postgres -d smoke && exit 0; sleep 1; done; exit 1',
    )
    query(
      "CREATE ROLE smoke LOGIN PASSWORD '" + password
        + "'; GRANT CREATE ON DATABASE smoke TO smoke; GRANT CREATE ON SCHEMA public TO smoke",
    )
    docker(
      'exec',
      '-i',
      id,
      'psql',
      '-Xq',
      '-v',
      'ON_ERROR_STOP=1',
      '--single-transaction',
      '-U',
      'smoke',
      '-d',
      'smoke',
      { input: sql },
    )
    const tables = Number(query("SELECT count(*) FROM pg_tables WHERE schemaname='public' AND tableowner='smoke'"))
    if (!(tables > 0)) { throw Error('Не созданы таблицы PostgreSQL') }
    row.postgres = { image: postgres, tables }
    // Статистику читаем из другой базы, чтобы не учитывать саму проверку.
    const sessions = () => Number(query("SELECT sessions FROM pg_stat_database WHERE datname='smoke'", 'postgres'))
    const before = sessions()
    const result = check({
      network: 'container:' + id,
      url: 'postgresql://smoke:' + password + '@127.0.0.1:5432/smoke',
    })
    row.postgres.sessions = sessions() - before
    if (!(row.postgres.sessions > 0)) { throw Error('Нет подключений приложения к PostgreSQL') }
    return result
  } finally {
    docker('rm', '-f', '-v', id)
  }
}
