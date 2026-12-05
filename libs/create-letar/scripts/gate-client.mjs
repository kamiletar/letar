import assert from 'node:assert/strict'
import { createHash, createHmac, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { exportHandoff } from '../../../scripts/starter-handoff/export.mjs'
import { makeMediaBundle, restoreMedia } from '../../../scripts/starter-handoff/media.mjs'
import { planHandoff } from '../../../scripts/starter-handoff/report.mjs'

const repo = resolve(import.meta.dirname, '../../..')
const scope = '@gate-source/domain'
const callback = 'callback-one'
const migration = `
CREATE TABLE customer_accounts (title text NOT NULL, token_digest text NOT NULL);
CREATE TABLE customer_events (event_id text PRIMARY KEY);
CREATE TABLE schema_history (version int PRIMARY KEY);
INSERT INTO schema_history VALUES (1);
`
const jsonFile = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n')
const secret = () => randomBytes(24).toString('hex')

function dataFixture({ run, remote, retry, mountPrivate, id, sandbox, revision }) {
  const tools = 'fixture-database'
  const toolDirectory = '/fixture/source/scripts/starter-handoff'
  const image = 'letar-gate-data:local'
  const project = id + '-client-preview'
  const network = project + '_default'
  const base = '/home/fixture/.local/share/letar/' + project
  const adapter = (args, input) => run('docker', ['exec', '-i', id, ...args], { input })
  const pg = (...args) => remote('docker', ...args)
  const sql = (container, database, query) =>
    pg('exec', container, 'psql', '-XAtq', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', database, '-c', query)
  const tool = (...args) =>
    JSON.parse(
      pg(
        'exec',
        '-e',
        'PGSERVICEFILE=/handoff/service.conf',
        tools,
        'node',
        toolDirectory + '/database-cli.mjs',
        ...args,
      ),
    )
  const login = 'Bearer ' + secret()
  const appPassword = secret()
  const sourcePassword = secret()
  const sourceAdminPassword = secret()
  const targetAdminPassword = secret()
  const oldCallbackKey = secret()
  const callbackKey = secret()
  const install = (name, value) => mountPrivate(base + '/' + name, value)
  const hash = createHash('sha256').update(login).digest('hex')
  const put = (dst, input) =>
    adapter(['docker', 'exec', '-i', tools, 'sh', '-ec', 'umask 077; cat > "$1"', '--', '/handoff/' + dst], input)
  return {
    base,
    login,
    callbackKey,
    oldCallbackKey,
    async restore() {
      adapter(
        ['docker', 'build', '-q', '--tag', image, '-'],
        `FROM node:24.22.1-bookworm-slim AS node
FROM postgres:17-bookworm
COPY --from=node /usr/local/bin/node /usr/local/bin/node
`,
      )
      pg(
        'network',
        'create',
        '--label',
        'com.docker.compose.project=' + project,
        '--label',
        'com.docker.compose.network=default',
        network,
      )
      for (const [name, password] of [['old-pg', sourceAdminPassword], ['client-pg', targetAdminPassword]]) {
        pg('run', '-d', '--name', name, '--network', network, '-e', 'POSTGRES_PASSWORD=' + password, image)
        await retry(
          () => pg('exec', name, 'pg_isready', '-h', '127.0.0.1', '-U', 'postgres'),
          'PostgreSQL не запустилась.',
        )
      }
      sql('old-pg', 'postgres', 'CREATE DATABASE original')
      sql(
        'old-pg',
        'original',
        migration + `
        INSERT INTO customer_accounts VALUES ('Synthetic client', '${hash}');
        CREATE ROLE handoff_reader LOGIN PASSWORD '${sourcePassword}';
        GRANT CONNECT ON DATABASE original TO handoff_reader;
        GRANT USAGE ON SCHEMA public TO handoff_reader;
        GRANT SELECT ON ALL TABLES IN SCHEMA public TO handoff_reader;
      `,
      )
      sql('client-pg', 'postgres', `CREATE ROLE client_app LOGIN PASSWORD '${appPassword}'`)
      pg('run', '-d', '--name', tools, '--network', network, '--entrypoint', 'sleep', image, 'infinity')
      pg('exec', tools, 'mkdir', '-p', '/handoff', toolDirectory)
      for (const file of ['database-cli.mjs', 'database.mjs', 'private-artifacts.mjs']) {
        const source = readFileSync(join(repo, 'scripts/starter-handoff', file))
        adapter(['docker', 'exec', '-i', tools, 'sh', '-ec', 'cat > "$1"', '--', toolDirectory + '/' + file], source)
      }
      put(
        'service.conf',
        `[original]\nhost=old-pg\ndbname=original\nuser=handoff_reader\npassword=${sourcePassword}\n[target]\nhost=client-pg\ndbname=postgres\nuser=postgres\npassword=${targetAdminPassword}\n`,
      )
      put(
        'checks.json',
        JSON.stringify({
          tables: ['customer_accounts', 'customer_events'].map((table) => ({ schema: 'public', table })),
          migrationHistory: { schema: 'public', table: 'schema_history' },
        }),
      )
      const snap = tool(
        'snapshot',
        '--service',
        'original',
        '--output',
        '/handoff/database',
        '--checks',
        '/handoff/checks.json',
        '--revision',
        revision,
      )
      assert.equal(snap.status, 'snapshot-ready')
      const digest = pg('exec', tools, 'sha256sum', '/handoff/database/database.dump').split(/\s/)[0]
      const options = [
        '--service',
        'target',
        '--bundle',
        '/handoff/database',
        '--sha256',
        digest,
        '--database',
        'customer',
        '--owner',
        'client_app',
        '--free-bytes',
        '1073741824',
      ]
      tool('plan', ...options)
      const restored = tool('restore', ...options, '--report', '/handoff/restore.json')
      assert.equal(restored.status, 'restored')
      pg('rm', '-f', '-v', 'old-pg', tools)
      install('.env.database', `DATABASE_URL=postgresql://client_app:${appPassword}@client-pg:5432/customer\n`)
      install('.env.runtime', `FIXTURE_CALLBACK_KEY=${callbackKey}\n`)

      const media = join(sandbox, 'source-media')
      const rehearsal = join(sandbox, 'client-media')
      const bundle = join(sandbox, 'media-bundle')
      mkdirSync(media)
      writeFileSync(join(media, 'public.txt'), 'public media fixture')
      writeFileSync(join(media, 'private.txt'), 'private media fixture')
      const portable = await makeMediaBundle({ source: media, output: bundle })
      await restoreMedia({ bundle, output: rehearsal, expectedSha256: portable.manifestSha256 })
      // UID/GID пользователя node в образе стартера не зависит от UID SSH-пользователя.
      remote('install', '-d', '-o', '1000', '-g', '1000', '-m', '0500', base + '/media')
      for (const file of ['public.txt', 'private.txt']) {
        install('media/' + file, readFileSync(join(rehearsal, file)))
        remote('chmod', '0444', base + '/media/' + file)
      }
      return { snapshotSeconds: snap.snapshotSeconds, restoreSeconds: restored.restoreSeconds, files: 2 }
    },
  }
}

async function checkData(url, fixture, version, sendCallback) {
  const read = (suffix = '', token) =>
    fetch(url + '/api/client' + suffix, {
      headers: token ? { authorization: token } : undefined,
      signal: AbortSignal.timeout(10_000),
    })
  const privateResponse = await read('?media=private')
  assert.equal(privateResponse.status, 401)
  const publicFile = await read('?media=public')
  assert.equal(publicFile.status, 200, 'Публичный файл должен быть доступен через контейнер.')
  assert.equal(await publicFile.text(), 'public media fixture')
  const privateFile = await read('?media=private', fixture.login)
  assert.equal(privateFile.status, 200, 'Восстановленная учётка должна читать закрытый файл.')
  assert.equal(await privateFile.text(), 'private media fixture')
  if (sendCallback) {
    const body = JSON.stringify({ id: callback })
    const post = (key) =>
      fetch(url + '/api/client', {
        method: 'POST',
        body,
        headers: { 'x-fixture-signature': createHmac('sha256', key).update(body).digest('hex') },
        signal: AbortSignal.timeout(10_000),
      })
    assert.equal((await post(fixture.oldCallbackKey)).status, 401)
    for (let count = 0; count < 2; count++) { assert.equal((await post(fixture.callbackKey)).status, 200) }
  }
  assert.deepEqual(await (await read('', fixture.login)).json(), {
    label: 'Shared client contract',
    title: 'Synthetic client',
    version,
    events: 1,
  })
}

export async function testClientHandoff(gate) {
  const { sandbox, id, alpha, nx, git, bun, commit, profile, ssh, terminal, status, report } = gate
  const start = performance.now()
  const source = join(sandbox, 'original')
  const exported = join(sandbox, 'exported')
  const cwd = join(sandbox, 'client')
  git(sandbox, 'clone', '-q', alpha.cwd, source)
  bun(source, 'install', '--frozen-lockfile')
  bun(source, 'x', 'nx', 'g', '@letar/nx:new-lib', '--name=domain', '--scope=gate-source', '--interactive=false')
  writeFileSync(join(source, 'libs/domain/src/index.ts'), "export const gateLabel = 'Shared client contract'\n")
  const webPath = join(source, 'apps/web/package.json')
  const web = JSON.parse(readFileSync(webPath, 'utf8'))
  Object.assign(web.dependencies, { pg: '8.16.3', [scope]: 'workspace:*' })
  web.devDependencies = { ...web.devDependencies, '@types/pg': '8.15.6' }
  jsonFile(webPath, web)
  writeFileSync(
    join(source, 'apps/web/next.config.mjs'),
    "export default { transpilePackages: ['@gate-source/domain'] }\n",
  )
  const route = 'apps/web/src/app/api/client/route.ts'
  mkdirSync(join(source, 'apps/web/src/app/api/client'), { recursive: true })
  writeFileSync(join(source, route), readFileSync(join(import.meta.dirname, 'gate-client-route.ts.template')))
  mkdirSync(join(source, 'apps/web/migrations'), { recursive: true })
  writeFileSync(join(source, 'apps/web/migrations/0001.sql'), migration)
  bun(source, 'install')
  const originalRevision = commit(source, 'Existing customer application')
  const graph = {
    nodes: { web: { type: 'app', data: { root: 'apps/web' } }, domain: { type: 'lib', data: { root: 'libs/domain' } } },
    dependencies: { web: [{ source: 'web', target: 'domain' }] },
  }
  const approved = planHandoff({ directory: source, graph, project: 'web' })
  await exportHandoff({
    directory: source,
    graph,
    project: 'web',
    approved,
    output: exported,
    include: ['web', 'domain'],
    pluginTarball: nx,
  })
  git(exported, 'init', '-q')
  commit(exported, 'Customer export')
  git(sandbox, 'clone', '-q', exported, cwd)
  bun(cwd, 'install', '--frozen-lockfile')
  const config = join(cwd, 'apps/web/next.config.mjs')
  writeFileSync(
    config,
    "import { standaloneConfig } from '../../deploy/next-standalone.mjs'\n\nexport default { transpilePackages: ['@gate-source/domain'], ...standaloneConfig }\n",
  )
  bun(cwd, 'x', 'nx', 'g', '@letar/nx:deploy', '--project=web', '--interactive=false')
  const selected = await profile(cwd, id + '-client', ssh, 'postgres-external')
  bun(cwd, 'run', 'deploy:bootstrap', '--yes')
  const data = dataFixture({ ...gate, revision: originalRevision })
  const restored = await data.restore()
  const compose = join(cwd, 'deploy/compose.yaml')
  writeFileSync(
    compose,
    readFileSync(compose, 'utf8').replace(
      '    ports:',
      `    volumes:\n      - '${data.base}/media:/client-media:ro'\n    ports:`,
    ),
  )
  const migrate = join(cwd, 'deploy/migrate.mjs')
  writeFileSync(migrate, "console.log('Schema restored and checked by the client handoff gate.')\n")
  const initial = commit(cwd, 'Client deployment profile and runtime hooks')
  const confirmation = [/Выпустить эту ревизию\? Введи «([a-f0-9]{12})»: /, (match) => match[1]]
  await terminal(cwd, ['deploy'], [confirmation], (url) => checkData(url, data, 'one', true))
  const first = status(cwd)
  assert.equal(first.active.sha, initial)
  report('export, restore and client acceptance', start, {
    revision: initial,
    sourceRevision: originalRevision,
    profileAnswers: selected.answered,
    ...restored,
  })

  const next = performance.now()
  const apply = async (compatibility) => {
    const args = ['deploy:apply', '--profile', 'preview', '--schema-compatible', compatibility]
    const plan = bun(cwd, 'run', ...args, '--dry-run').match(/^ID плана: ([a-f0-9]{64})$/m)?.[1]
    assert.ok(plan)
    bun(cwd, 'run', ...args, '--confirm', plan)
  }
  const routePath = join(cwd, route)
  writeFileSync(routePath, readFileSync(routePath, 'utf8').replace("version: 'one'", "version: 'two'"))
  const second = commit(cwd, 'Compatible second client release')
  await apply(first.active.id)
  const current = status(cwd)
  assert.equal(current.active.sha, second)
  await apply(first.active.id)
  assert.deepEqual(status(cwd), current)
  await terminal(cwd, ['deploy:open'], [], (url) => checkData(url, data, 'two', false))
  bun(cwd, 'run', 'deploy:rollback', '--confirm', first.active.id)
  const rolled = status(cwd)
  assert.equal(rolled.active.sha, initial)
  await terminal(cwd, ['deploy:open'], [], (url) => checkData(url, data, 'one', false))

  const healthPath = join(cwd, 'apps/web/src/app/api/letar-health/route.ts')
  writeFileSync(healthPath, "export function GET() { return new Response('fixture failure', { status: 503 }) }\n")
  const rejected = commit(cwd, 'Bad health candidate')
  await assert.rejects(apply(rolled.active.id))
  const afterFailure = status(cwd)
  assert.equal(afterFailure.active.sha, initial)
  assert.equal(afterFailure.health, 'healthy')
  await terminal(cwd, ['deploy:open'], [], (url) => checkData(url, data, 'one', false))
  report('retry, roll back client and reject unhealthy build', next, {
    approved: second,
    rolledBack: initial,
    rejected,
  })
}
