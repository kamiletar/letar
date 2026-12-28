#!/usr/bin/env bun
import { spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { createMirror } from './local-build/blog.mjs'
import {
  buildFailure,
  buildRequest,
  cachedBuild,
  comicFiles,
  compilerHeap,
  dependencies,
  forbidden,
  guardsDatabase,
  inputPath,
  libraryProfile,
  runtimeRecipe,
  second,
  third,
  thirdTools,
  tools,
} from './local-build/plan.mjs'
import { needsPostgres, schemaRecipe, withPostgres } from './local-build/postgres.mjs'
import { snapshot } from './local-build/resources.mjs'
import { checkCertificates, codeDirectory, dbLibs, dbTools, isSchemaInput } from './local-build/second.mjs'
import { lockedArchive, nativeImage } from './local-build/sharp.mjs'

const { requested, override } = buildRequest(process.argv.slice(2))
const root = resolve(import.meta.dir, '..')
process.chdir(root)
const scripts = join(root, 'scripts/local-build')
const read = (path) => readFileSync(path, 'utf8')
const home = join(root, '.claude/artifacts/local-build')
mkdirSync(home, { recursive: true })
const run = mkdtempSync(join(home, 'run-'))
let log = join(run, 'prepare.log')
function call(bin, args, input) {
  const result = spawnSync(bin, args, { encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024, timeout: 1200000 })
  const output = (result.stdout ?? '') + (result.stderr ?? '')
  if (bin === 'docker') { appendFileSync(log, output) }
  if (result.status !== 0) {
    const lines = output.split('\n')
    const clue = buildFailure(lines)
    throw result.error ?? Error([bin, clue, output.trim().split('\n').at(-1)].filter(Boolean).join(' — ').slice(0, 800))
  }
  return result.stdout.trim()
}
const git = (...args) => call('git', args)
const docker = (...args) => {
  const input = typeof args.at(-1) === 'object' ? args.pop().input : undefined
  return call('docker', ['--context', 'desktop-linux', ...args], input)
}
const revision = process.env.LETAR_BUILD_REVISION ?? 'HEAD'
if (revision !== 'HEAD' && !/^[0-9a-f]{40}$/.test(revision)) { throw Error('Нужен полный SHA') }
const sha = git('rev-parse', '--verify', revision + '^{commit}')
const short = sha.slice(0, 12)
console.log('Снимок', sha, 'отчёт', run)
const base = 'node:24.24.0-bookworm'
const build = ['build', '--progress=plain', '--pull=false']
const source = Bun.JSONC.parse(git('show', sha + ':bun.lock'))
const cache = join(home, 'resources')
let native
const images = new Map()
const withSchema = (name) => third.includes(name) || second.includes(name) && name !== 'blog'
function prepare(name) {
  const profile = third.includes(name) ? 'third' : withSchema(name)
    ? 'db'
    : name === 'greenway'
    ? 'greenway'
    : ['starter-docs', 'aira-web'].includes(name)
    ? 'spec'
    : 'next'
  if (images.has(profile)) { return images.get(profile) }
  const sub = profile === 'greenway'
    ? greenwayDependencies(source)
    : dependencies(
      source,
      profile === 'third'
        ? [...tools, ...dbTools, ...thirdTools]
        : profile === 'db'
        ? [...tools, ...dbTools]
        : profile === 'spec'
        ? [...tools, 'vitest']
        : tools,
    )
  return dependencyImage(profile, sub)
}

function dependencyImage(profile, sub) {
  const dir = join(run, 'deps-' + profile)
  mkdirSync(dir, { recursive: true })

  const lock = JSON.stringify(sub, null, 2)
  let recipe = join(scripts, 'deps.Dockerfile')
  if (profile === 'db' || profile === 'third') {
    const original = read(recipe)
    recipe = join(dir, 'Dockerfile')
    writeFileSync(
      recipe,
      original
        + '\nRUN node node_modules/@prisma/engines/scripts/postinstall.js && test -x node_modules/@prisma/engines/schema-engine-debian-openssl-3.0.x\n',
    )
  }
  const image = 'letar-local-deps:' + createHash('sha256').update(lock).update(read(recipe)).digest('hex').slice(0, 16)
  writeFileSync(join(dir, 'bun.lock'), lock)
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ ...sub.workspaces[''], private: true }, null, 2))
  // Тег уже учитывает рецепт и всё поддерево bun.lock. Повторный экспорт
  // менял бы digest из-за новой метки времени в аттестации BuildKit.
  if (!docker('image', 'ls', '--quiet', image)) {
    docker(...build, '-t', image, '-f', recipe, dir)
  }
  images.set(profile, image)
  return image
}

function greenwayDependencies(source) {
  const prefix = source.workspaces['apps/greenway'].name + '/'
  const packages = { ...source.packages }
  for (
    const [key, value] of Object.entries(source.packages)
  ) { if (key.startsWith(prefix)) { packages[key.slice(prefix.length)] = value } }
  packages['@next/swc-linux-x64-gnu'] = packages['next/@next/swc-linux-x64-gnu']
  return dependencies({ packages }, [
    'next',
    'nx',
    '@nx/nx-linux-x64-gnu',
    '@next/swc-linux-x64-gnu',
    'typescript',
    '@types/node',
    '@types/react',
    '@types/react-dom',
    'react',
    'react-dom',
    'sharp',
    'vitest',
  ])
}

function extract(ctx, repo, rev, prefix, paths) {
  const tar = join(run, 'input.tar')
  git('-C', repo, 'archive', '--format=tar', '--output=' + tar, '--prefix=' + prefix, rev, '--', ...paths)
  call('tar', ['-xf', tar, '-C', ctx])
  rmSync(tar)
}
function sources(name, ctx) {
  const app = 'apps/' + name
  const entry = git('ls-tree', sha, app)
  const sub = entry.startsWith('160000')
  if (override?.name === name && !sub) { throw Error('Приложение не является подмодулем') }
  const rev = override?.name === name
    ? git('-C', app, 'rev-parse', '--verify', override.sha + '^{commit}')
    : sub
    ? entry.split(/\s+/)[2]
    : sha
  const repo = sub ? app : '.'
  const prefix = sub ? app + '/' : ''
  const names = git('-C', repo, 'ls-tree', '--name-only', sub ? rev : rev + ':' + app).split('\n')
  const paths = names.filter((x) =>
    withSchema(name) && isSchemaInput(x) || inputPath(x) || inputPath(x + '/index')
    || x === 'build' && name === 'pravda'
  )
  if (name === 'kami') { paths.push('keystatic.config.ts') }
  if (name === 'svoichuzhie') { paths.push('PLAN.md', 'CLIENT_TODO.md') }
  if (name === 'archetest') { paths.push('docs/art-direction/lake.webp', 'docs/art-direction/lake-mobile.webp') }
  extract(ctx, repo, rev, prefix, paths.map((x) => sub ? x : app + '/' + x))
  const libs = withSchema(name) ? dbLibs : name === 'dashboard-agent'
    ? 'email glitchtip redis-client'
    : 'analytics ui hooks chakra-provider glitchtip theme-check seo github-releases semver-compare format-utils'
  const files = libs.split(' ').map((x) => 'libs/' + x)
  if (third.includes(name)) {
    files.push('libs/url-query-state', 'libs/data-export')
  }
  if (name === 'animatrona-tracker') {
    files.push(
      'libs/animatrona-ui',
      'libs/animatrona-franchise-graph',
      'libs/animatrona-types',
      'libs/animatrona-utils',
      'libs/video-player-core',
      'libs/video-player-react',
    )
  }
  if (name === 'driving-school') {
    files.push('libs/contract-generator', 'libs/validation-utils')
    const db = 'libs/driving-school-db'
    extract(ctx, db, git('rev-parse', sha + ':' + db), db + '/', [
      'package.json',
      'src',
      'tsconfig.json',
      'tsconfig.lib.json',
    ])
  }
  if (['flora', 'dsperevod', 'domwellbes', 'driving-school', 'kami'].includes(name)) {
    files.push(
      'libs/yandex-metrika',
    )
  }
  if (name === 'aira-web') { files.push('libs/i18n-proxy') }
  if (['form-docs', 'mera', 'blog'].includes(name)) {
    files.push('libs/forms', 'libs/forms-core', 'libs/forms-react', 'libs/env-load', 'libs/eager-jsx-check')
  }
  if (name === 'form-docs') {
    files.push(
      'libs/forms-query',
      'libs/forms-angular',
      'libs/forms-vue',
      'libs/forms-shadcn',
      'libs/forms-vue-shadcn',
      'apps/form-develop-app/src',
      'apps/form-develop-app-shadcn/src',
      'apps/form-example/src',
    )
  }
  extract(ctx, '.', sha, '', ['tsconfig.base.json', 'tsconfig.next-app.json', ...files])
  for (const item of readdirSync(ctx, { recursive: true, withFileTypes: true })) {
    if (item.name === 'uploads' && item.isDirectory()) {
      const path = join(item.parentPath, item.name)
      if (
        codeDirectory(relative(ctx, path).replaceAll('\\', '/'), readdirSync(path, { withFileTypes: true }))
      ) { continue }
    }
    if (item.isSymbolicLink() || forbidden(item.name)) { throw Error('Запрещённый вход сборки: ' + item.name) }
  }
  if (name === 'aprel8008') {
    const rows = git('-C', repo, 'ls-tree', '-r', rev, '--', 'uploads/comics/7-sester').split('\n')
    const comics = comicFiles(rows)
    extract(ctx, repo, rev, prefix, comics)
    for (const file of comics) {
      const bytes = readFileSync(join(ctx, app, file))
      if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
        throw Error('Некорректный WebP комикса')
      }
    }
  }
  if (name === 'studio') {
    const cert = 'certs/russian-trusted-ca.pem'
    const pem = git('-C', repo, 'show', rev + ':' + (sub ? '' : app + '/') + cert)
    checkCertificates(pem)
    mkdirSync(join(ctx, app, 'certs'))
    writeFileSync(join(ctx, app, cert), pem + '\n')
  }
  return rev
}
function recipe(name, ctx, depImage) {
  const original = read(join(ctx, 'apps', name, 'Dockerfile.production'))
  if (name === 'dashboard-agent') {
    if (!original.includes('RUN bun build ')) { throw Error('Изменилась сборочная команда агента') }
    return original.replace('RUN bun build', 'RUN --network=none bun build')
  }
  cpSync(join(scripts, 'compile.mjs'), join(ctx, 'compile.mjs'))
  if (withSchema(name)) {
    cpSync(join(scripts, 'generate.mjs'), join(ctx, 'generate.mjs'))
  }
  // Дополнительные пакеты видны только своей библиотеке. Общее дерево и кеш остальных приложений не меняются.
  const extra = libraryProfile(name)
  const layer = extra ? dependencyImage(extra.lib, dependencies(source, extra.packages)) : undefined
  const dom = name === 'mandala' ? dependencyImage('mandala-dom', dependencies(source, ['jsdom'])) : undefined
  const noDb = guardsDatabase(name)
  if (noDb) { cpSync(join(scripts, 'no-db.cjs'), join(ctx, 'no-db.cjs')) }
  const offline = existsSync(join(ctx, 'responses.json'))
  if (offline) { cpSync(join(scripts, 'offline.cjs'), join(ctx, 'offline.cjs')) }
  return [
    'FROM ' + depImage + ' AS compiler',
    'COPY . /work/',
    ...(name === 'driving-school' ? ['ENV LETAR_LOCAL_BUILD=1'] : []),
    ...(extra ? ['COPY --from=' + layer + ' /work/node_modules/ /work/libs/' + extra.lib + '/node_modules/'] : []),
    ...(dom ? ['COPY --from=' + dom + ' /work/node_modules/ /work/apps/mandala/node_modules/'] : []),
    ...(noDb ? ['ENV NODE_OPTIONS="--max-old-space-size=' + compilerHeap(name) + ' --require=/work/no-db.cjs"'] : []),
    ...(offline ? ['ENV NODE_OPTIONS="--max-old-space-size=3584 --require=/work/offline.cjs"'] : []),
    'RUN --network=none --mount=type=cache,sharing=locked,id=letar-next-' + name + ',target=/work/apps/' + name
    + '/.next/cache node compile.mjs ' + name,
    ...(noDb
      ? [
        'RUN --network=none if test -f /work/db-attempt; then head -n 16 /work/db-attempt; grep -F "/.next/server/app/" /work/db-attempt | sort -u | head -n 40; exit 1; fi',
      ]
      : []),
    ...(needsPostgres(name) ? [schemaRecipe(name)] : []),
    runtimeRecipe(original, native),
    ...(name === 'aprel8008'
      ? [
        'COPY --from=compiler /work/apps/aprel8008/uploads/comics/7-sester/ /app/apps/aprel8008/uploads/comics/7-sester/',
      ]
      : []),
  ].join('\n')
}

function verify(name, image, port, db, mirror) {
  const env = withSchema(name) && name !== 'form-example'
    ? [
      '-e',
      'DATABASE_URL=' + (db?.url ?? 'postgresql://test:test@127.0.0.1:1/test'),
      '-e',
      'BETTER_AUTH_URL=http://127.0.0.1:' + port,
      '-e',
      'BETTER_AUTH_SECRET=' + randomBytes(32).toString('hex'),
      '-e',
      'AUTH_ENCRYPTION_KEY=' + randomBytes(32).toString('hex'),
    ]
    : []
  const id = docker(
    'run',
    '-d',
    '--network',
    db?.network ?? 'none',
    '--pull=never',
    ...env,
    ...(mirror?.args ?? []),
    image,
  )
  try {
    return call('docker', [
      '--context',
      'desktop-linux',
      'run',
      '--rm',
      '-i',
      '--network',
      db?.network ?? 'container:' + id,
      '--pull=never',
      base,
      'node',
      '--input-type=module',
      '-',
      name,
      port,
    ], read(join(scripts, 'probe.mjs')))
  } catch (error) {
    docker('logs', '--tail', '30', id)
    throw error
  } finally {
    docker('rm', '-f', id)
  }
}

const summary = []
const endpoint = docker('context', 'inspect', 'desktop-linux', '--format', '{{.Endpoints.docker.Host}}')
if (!endpoint.startsWith('npipe:////./pipe/') || docker('info', '--format', '{{.OSType}}') !== 'linux') {
  throw Error('Нужен локальный Docker Desktop Linux')
}
if (
  requested.some((n) => !['dashboard-agent', 'pravda'].includes(n))
  && !docker('image', 'ls', '--quiet', 'letar-node-runtime:24')
) {
  const dir = join(run, 'base')
  mkdirSync(dir)
  writeFileSync(join(dir, 'Dockerfile'), git('show', sha + ':infra/docker/letar-node-runtime/Dockerfile'))
  docker(...build, '--network=none', '-t', 'letar-node-runtime:24', dir)
}
if (!docker('image', 'ls', '--quiet', base)) { docker('pull', base) }
for (const name of requested) {
  const start = Date.now()
  const row = { name, sha, ok: false, stage: 'prepare' }
  const ctx = join(run, name)
  mkdirSync(ctx)
  log = join(run, name + '.log')
  console.log('Сборка', name)
  try {
    const depImage = name === 'dashboard-agent' ? undefined : prepare(name)
    row.revision = sources(name, ctx)
    if (['studio', 'driving-school', 'domwellbes'].includes(name)) {
      writeFileSync(join(ctx, 'xlsx.tgz'), await lockedArchive(source.packages, 'xlsx', cache))
    }
    row.warnings = await snapshot(name, ctx, join(home, 'resources'))
    for (const warning of row.warnings) { console.warn(warning) }
    if (!['dashboard-agent', 'pravda', 'time'].includes(name)) {
      native ??= await nativeImage(source.packages, cache, run, docker)
    }
    const file = join(run, name + '.Dockerfile')
    const contents = recipe(name, ctx, depImage)
    writeFileSync(file, contents)
    const port = contents.match(/^EXPOSE (\d+)/m)?.[1]
    if (!port) { throw Error('Не указан порт') }
    const image = 'letar-local/' + name + ':' + short + (override?.name === name ? '-' + row.revision.slice(0, 12) : '')
    row.stage = 'build'
    docker(...build, '-t', image, '-f', file, ctx)
    row.cached = cachedBuild(read(log))
    row.image = image
    row.id = docker('image', 'inspect', image, '--format', '{{.Id}}')
    row.bytes = Number(docker('image', 'inspect', image, '--format', '{{.Size}}'))
    if (!['dashboard-agent', 'pravda'].includes(name)) {
      row.stage = 'sharp'
      row.sharp = call('docker', [
        '--context',
        'desktop-linux',
        'run',
        '--rm',
        '-i',
        '--network',
        'none',
        '--pull=never',
        '--entrypoint',
        'node',
        '-w',
        '/app/apps/' + name,
        row.id,
        '-',
      ], read(join(scripts, 'probe-sharp.cjs')))
      console.log(name, row.sharp)
    }
    const mirror = name === 'blog' ? createMirror(run) : undefined
    if (mirror) { row.mirror = mirror.digest }
    const check = (db) => {
      row.stage = 'verify'
      return verify(name, row.id, port, db, mirror)
    }
    if (needsPostgres(name)) {
      row.stage = 'postgres'
      const dir = join(run, name + '-db')
      docker(...build, '--target', 'database', '-o', dir, '-f', file, ctx)
      row.check = withPostgres(docker, read(join(dir, 'init.sql')), row, check)
    } else { row.check = check() }
    row.stage = 'done'
    row.ok = true
  } catch (error) {
    row.error = error.message
    console.error(row.error)
  } finally {
    rmSync(ctx, { recursive: true, force: true })
    row.seconds = Math.round((Date.now() - start) / 100) / 10
    summary.push(row)
    writeFileSync(join(run, 'report.json'), JSON.stringify(summary, null, 2))
    console.log(name, row.ok ? 'OK' : 'ОШИБКА', row.seconds, 'с', row.cached ? 'кеш' : '', row.check ?? '')
  }
}
const probes = summary.filter((row) => row.sharp || row.stage === 'sharp')
console.log('Проверка sharp: ' + probes.filter((row) => row.sharp).length + '/' + probes.length)
const failures = summary.filter((row) => !row.ok)
console.log('Проверено успешно: ' + (summary.length - failures.length) + '/' + summary.length)
for (const row of failures) { console.error(row.name + ' (' + row.stage + ') — ' + join(run, row.name + '.log')) }
const warnings = summary.filter((row) => row.warnings?.length).map((row) => row.name)
if (warnings.length) { console.warn('Проверь данные релизов GitHub: ' + warnings.join(', ')) }
if (failures.length) { process.exitCode = 1 }
