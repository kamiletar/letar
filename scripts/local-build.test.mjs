import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMirror } from './local-build/blog.mjs'
import {
  applicationProfile,
  buildFailure,
  buildRequest,
  cachedBuild,
  comicFiles,
  compilerHeap,
  compilerOptions,
  dependencies,
  forbidden,
  guardsDatabase,
  inputPath,
  libraryProfile,
  runtimeRecipe,
  selectApps,
  thirdTools,
} from './local-build/plan.mjs'
import { needsPostgres, schemaRecipe, withPostgres } from './local-build/postgres.mjs'
import { resources, snapshot } from './local-build/resources.mjs'
import { checkCertificates, codeDirectory } from './local-build/second.mjs'
import { archive, binding, lockedArchive, vips } from './local-build/sharp.mjs'

test('явная очередь без произвольных путей и повторов', () => {
  expect(selectApps(['--all'])).toHaveLength(10)
  expect(selectApps(['mera', 'mera'])).toEqual(['mera'])
  for (const x of [[], ['../apps'], ['--all', 'mera'], ['constructor'], ['other']]) {
    expect(() => selectApps(x)).toThrow()
  }
})
test('рабочие файлы, ключи и загрузки не попадают в контекст', () => {
  for (
    const x of [
      '.env.docker.enc',
      'src/.env.local',
      'public/uploads/x',
      'src/private.key',
      'private-uploads/a',
      'src/../other',
      'tasks/one.md',
      'node_modules/a',
    ]
  ) { expect(inputPath(x)).toBeFalse() }
  for (const x of ['public/index.html', 'src/app/page.tsx', 'next.config.js', 'content/docs/a.mdx']) {
    expect(inputPath(x)).toBeTrue()
  }
})
test('сохраняет вложенную версию пакета и не тянет чужие рабочие области', () => {
  const packages = {
    a: ['a@1.2.3', '', { dependencies: { b: '1' } }],
    b: ['b@2'],
    'a/b': ['b@1', '', { dependencies: { c: '*' } }],
    c: ['c@1'],
    other: ['other@workspace:apps/other'],
  }
  const result = dependencies({ packages }, ['a'])
  expect(Object.keys(result.packages).sort()).toEqual(['a', 'a/b', 'c'])
  expect(result.workspaces[''].dependencies).toEqual({ a: '1.2.3' })
  expect(() => dependencies({ packages }, ['unknown'])).toThrow()
})
test('копирует результаты компиляции только из внутреннего этапа', () => {
  expect(runtimeRecipe('FROM runtime\nCOPY --chown=1001 apps/mera/public ./public')).toContain(
    'COPY --from=compiler --chown=1001 /work/apps/mera/public',
  )
  expect(runtimeRecipe('COPY --from=tz /usr/share/zoneinfo /usr/share/zoneinfo')).toContain('--from=tz')
})
test('кеш загрузки базы не считается попаданием в кеш компиляции', () => {
  const command = '#9 [compiler 3/3] RUN --network=none node compile.mjs mera'
  expect(cachedBuild('#2 CACHED\n' + command + '\n#9 DONE 1s')).toBeFalse()
  expect(cachedBuild('#9 CACHED\n' + command + '\n#9 DONE 1s')).toBeFalse()
  expect(cachedBuild(command + '\r\n#9 CACHED\r\n')).toBeTrue()
  expect(cachedBuild('#18 [builder 9/9] RUN --network=none bun build ./index.ts\n#18 CACHED')).toBeTrue()
})
test('снимки ограничены публичными API и проверяемыми шрифтами', () => {
  for (const name of selectApps(['--all'])) {
    for (const { url, hash } of resources(name)) {
      const address = new URL(url)
      expect(address.protocol).toBe('https:')
      if (hash) {
        expect(hash).toMatch(/^[a-f0-9]{64}$/)
        expect(address.host).toBe('raw.githubusercontent.com')
      } else { expect(address.host).toBe('api.github.com') }
    }
  }
  expect(resources('dashboard-agent')).toEqual([])
})
test('фильтр применим к вложенным файлам любых библиотек', () => {
  for (const path of ['.env.production', '.npmrc', 'API.KEY', 'private-uploads', 'src/sub/.env']) {
    expect(forbidden(path)).toBeTrue()
  }
})
test('отклоняет внешнюю ссылку вместо npm-пакета', () => {
  expect(() => dependencies({ packages: { evil: ['evil@https://example.invalid/a'] } }, ['evil'])).toThrow()
})

test('проверка отклоняет подмену JS страницей и переход на другой порт', async () => {
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(req) {
      if (new URL(req.url).pathname === '/') {
        return new Response('<html><script src="/_next/static/site.js"></script></html>', {
          headers: { 'content-type': 'text/html' },
        })
      }
      if (mode === 'redirect') { return Response.redirect('http://127.0.0.1:1/') }
      if (mode === 'missing') { return new Response(null, { status: 404 }) }
      return new Response(mode === 'html' ? '<html>ошибка</html>' : 'void 0', {
        headers: { 'content-type': mode === 'html' ? 'text/html' : 'application/javascript' },
      })
    },
  })
  let mode = 'ok'
  try {
    for (mode of ['ok', 'html', 'redirect', 'missing']) {
      const child = Bun.spawn(['node', import.meta.dir + '/local-build/probe.mjs', 'mera', String(server.port)], {
        stdout: 'ignore',
        stderr: 'ignore',
      })
      expect(await child.exited === 0).toBe(mode === 'ok')
    }
  } finally {
    server.stop(true)
  }
}, 30000)
test('обе очереди доступны отдельно и вместе', () => {
  expect(selectApps(['--second'])).toHaveLength(11)
  expect(selectApps(['--both'])).toEqual([...selectApps(['--all']), ...selectApps(['--second'])])
  expect(selectApps(['mugcup'])).toEqual(['mugcup'])
})
test('добавляет нативные модули только в Alpine с Next.js', () => {
  const alpine = 'FROM letar-node-runtime:24 AS runner\nCOPY apps/a/.next/standalone ./'
  expect(runtimeRecipe(alpine, 'local-native:1')).toContain(
    'COPY --from=local-native:1 /modules/ /app/node_modules/@img/',
  )
  expect(() => runtimeRecipe(alpine)).toThrow()
  for (const base of ['node:24-slim', 'nginx:alpine']) {
    expect(runtimeRecipe('FROM ' + base, 'local-native:1')).not.toContain('local-native')
  }
})

test('версии musl должны совпадать с зависимостями sharp и libvips', () => {
  const packages = {
    sharp: ['sharp@1', '', { optionalDependencies: { [binding]: '1.2.3' } }],
    [binding]: [binding + '@1.2.3', '', { optionalDependencies: { [vips]: '4.5.6' } }],
    [vips]: [vips + '@4.5.6'],
  }
  expect(archive(packages, binding).url).toBe(
    'https://registry.npmjs.org/@img/sharp-linuxmusl-x64/-/sharp-linuxmusl-x64-1.2.3.tgz',
  )
  expect(archive(packages, vips).url).toContain('4.5.6.tgz')
  packages[vips][0] = vips + '@9.0.0'
  expect(() => archive(packages, vips)).toThrow()
  expect(() => archive({ xlsx: ['xlsx@https://example.invalid/a.tgz'] }, 'xlsx')).toThrow()
})
test('повреждённый архив в кеше отклоняется без обращения к сети', async () => {
  const dir = join(import.meta.dir, '../.claude/artifacts')
  mkdirSync(dir, { recursive: true })
  const cache = mkdtempSync(join(dir, 'sharp-test-'))
  const hash = 'sha512-' + createHash('sha512').update('expected').digest('base64')
  const packages = { xlsx: ['xlsx@https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz', {}, hash] }
  try {
    writeFileSync(join(cache, createHash('sha256').update(hash).digest('hex') + '.tgz'), 'bad')
    await expect(lockedArchive(packages, 'xlsx', cache)).rejects.toThrow('SHA-512')
  } finally {
    rmSync(cache, { recursive: true, force: true })
  }
})
test('исключения для исходников и CA не допускают ключи, ссылки или вложения', () => {
  const path = 'apps/mugcup/src/lib/uploads'
  const code = { name: 'index.ts', isFile: () => true }
  const route = 'apps/dsperevod/src/app/api/uploads'
  const handler = { ...code, name: 'route.ts' }
  expect(codeDirectory(route, [handler])).toBeTrue()
  expect(codeDirectory(route, [handler, code])).toBeFalse()
  expect(codeDirectory(route, [code])).toBeFalse()
  expect(codeDirectory(route, [{ ...handler, isFile: () => false }])).toBeFalse()
  expect(codeDirectory(path, [code])).toBeTrue()
  expect(codeDirectory(path, [{ ...code, name: 'image.jpg' }])).toBeFalse()
  expect(codeDirectory(path, [{ ...code, isFile: () => false }])).toBeFalse()
  expect(codeDirectory('apps/mugcup/uploads', [code])).toBeFalse()
  const crt = '-----BEGIN CERTIFICATE-----\nAA==\n-----END CERTIFICATE-----'
  expect(() => checkCertificates(crt)).not.toThrow()
  expect(() => checkCertificates(crt + '\n-----BEGIN PRIVATE KEY-----')).toThrow()
})

test('изолированная БД включена для выбранных приложений всех очередей', () => {
  expect(selectApps(['--both']).filter(needsPostgres).sort()).toEqual(['aboi', 'dashboard', 'flora', 'studio', 'time'])
  expect(selectApps(['--third']).filter(needsPostgres).sort()).toEqual([
    'animatrona-tracker',
    'aprel8008',
    'domwellbes',
    'driving-school',
    'dsperevod',
    'grandslamcup',
    'kami',
    'mandala',
    'svoichuzhie',
  ])
  expect(schemaRecipe('driving-school')).toContain('--to-schema libs/driving-school-db/src/generated/schema.prisma')
  expect(schemaRecipe('dashboard')).toContain('RUN --network=none')
  expect(schemaRecipe('dashboard')).toContain('--from-empty --to-schema apps/dashboard/src/generated/schema.prisma')
  expect(schemaRecipe('dashboard')).toContain('--config apps/dashboard/prisma.config.ts')
  expect(schemaRecipe('dashboard')).toContain('test -s /init.sql')
  expect(() => schemaRecipe('../prod')).toThrow()
})
test('при ошибке проверки временная БД удаляется, адрес задан только внутри контейнера', () => {
  const calls = []
  const docker = (...args) => {
    calls.push(args)
    if (args[0] === 'run') { return 'pg-id' }
    return '5'
  }
  expect(() =>
    withPostgres(docker, 'CREATE TABLE t(id int)', {}, ({ url, network }) => {
      expect(url).toMatch(/^postgresql:\/\/smoke:[\da-f]+@127\.0\.0\.1:5432\/smoke$/)
      expect(network).toBe('container:pg-id')
      throw Error('HTTP failed')
    })
  ).toThrow('HTTP failed')
  const start = calls.find((args) => args[0] === 'run')
  expect(start).toContain('none')
  expect(start).toContain('--tmpfs')
  expect(start).not.toContain('-p')
  expect(calls.at(-1)).toEqual(['rm', '-f', '-v', 'pg-id'])
})

test('не засчитывает пустую схему или HTTP без подключений к БД', () => {
  for (const tables of ['0', '5']) {
    const calls = []
    const docker = (...args) => {
      calls.push(args)
      if (args[0] === 'run') { return 'pg-test' }
      return tables
    }
    expect(() => withPostgres(docker, '', {}, () => 'HTTP 200')).toThrow(
      tables === '0' ? 'Не созданы таблицы' : 'Нет подключений',
    )
    expect(calls.at(-1)).toEqual(['rm', '-f', '-v', 'pg-test'])
  }
})

test('только flora получает PostGIS, учитываются только таблицы роли приложения', () => {
  const row = { name: 'flora' }
  const calls = []
  let count = 0
  withPostgres(
    (...args) => {
      calls.push(args)
      if (args[0] === 'run') { return 'pg-test' }
      if (String(args.at(-1)).includes('SELECT sessions')) { return String(++count) }
      return '5'
    },
    'sql',
    row,
    () => true,
  )
  expect(row.postgres.image).toBe('postgis/postgis:16-3.5-alpine')
  expect(row.postgres.sessions).toBe(1)
  expect(calls.some((args) => String(args.at(-1)).includes("tableowner='smoke'"))).toBeTrue()
})

test('локальная ревизия допускается только для выбранного приложения и по полному SHA', () => {
  const flag = '--submodule=aboi@' + 'a'.repeat(40)
  expect(buildRequest(['aboi', 'blog', flag]).override).toEqual({ name: 'aboi', sha: 'a'.repeat(40) })
  for (const args of [['blog', flag], ['aboi', flag, flag], ['aboi', '--submodule=aboi@HEAD']]) {
    expect(() => buildRequest(args)).toThrow()
  }
})

test('зеркало блога содержит две локали, проверяемый выпуск и подключается только для чтения', () => {
  const run = mkdtempSync(join(import.meta.dir, '../.claude/artifacts/mirror-test-'))
  try {
    const { dir, digest, args } = createMirror(run)
    const state = JSON.parse(readFileSync(join(dir, 'state.json'), 'utf8'))
    const bytes = readFileSync(join(dir, 'releases', state.active, 'snapshot.json'))
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(digest)
    expect(state.active).toBe(digest)
    const post = JSON.parse(bytes.toString()).articles['local-check']
    expect(post.ru.lang).toBe('ru')
    expect(post.en.lang).toBe('en')
    expect(args).toContain('BLOG_MIRROR_PUBLIC_DIR=/mirror')
    expect(args).toContain('type=bind,source=' + dir + ',target=/mirror,readonly')
  } finally {
    rmSync(run, { recursive: true, force: true })
  }
})

test('снимки GitHub учитывают теги со второй страницы и останавливаются на короткой', async () => {
  mkdirSync(join(import.meta.dir, '../.claude/artifacts'), { recursive: true })
  const dir = mkdtempSync(join(import.meta.dir, '../.claude/artifacts/lt539-'))
  const original = globalThis.fetch
  const calls = []
  try {
    globalThis.fetch = async (url) => {
      calls.push(url)
      return Response.json(
        url.endsWith('&page=1') ? Array(100).fill({ tag_name: 'other' }) : [{ tag_name: 'kami-key-the-v1' }],
      )
    }
    expect(await snapshot('kami-key-the-landing', dir, dir)).toEqual([])
    expect(calls).toEqual(
      [1, 2].map((n) => 'https://api.github.com/repos/kamiletar/letar/releases?per_page=100&page=' + n),
    )
    expect(Object.keys(JSON.parse(readFileSync(join(dir, 'responses.json'), 'utf8')))).toEqual(calls)
  } finally {
    globalThis.fetch = original
    rmSync(dir, { recursive: true, force: true })
  }
})

test('третья очередь доступна отдельно, без изменения --both', () => {
  const third = selectApps(['--third'])
  expect(third).toEqual(
    'aprel8008 driving-school mandala svoichuzhie animatrona-tracker domwellbes dsperevod grandslamcup kami'.split(' '),
  )
  expect(new Set([...selectApps(['--both']), ...third]).size).toBe(30)
  expect(selectApps(['kami', 'driving-school'])).toEqual(['kami', 'driving-school'])
  expect(() => selectApps(['--third', 'time'])).toThrow()
})

test('профиль третьей очереди включает пакеты для сборки интерфейсов и CMS', () => {
  for (
    const pkg of [
      'swiper',
      'zustand',
      'shaka-player',
      '@xyflow/react',
      'react-yandex-metrika',
      '@keystatic/next',
      '@ai-sdk/react',
      '@chakra-ui/charts',
    ]
  ) {
    expect(thirdTools).toContain(pkg)
  }
})

test('локальные зависимости библиотек изолированы от общего дерева', () => {
  expect(libraryProfile('animatrona-tracker')).toEqual({
    lib: 'animatrona-franchise-graph',
    packages: ['@dagrejs/dagre'],
  })
  expect(libraryProfile('driving-school')).toEqual({ lib: 'contract-generator', packages: ['handlebars', 'puppeteer'] })
  expect(libraryProfile('mandala')).toBeUndefined()
  expect(libraryProfile('../unsafe')).toBeUndefined()
})

test('причина остановки сборки важнее предупреждений об импорте', () => {
  const warning = "Attempted import error: 'name' is not exported"
  const page = 'Error occurred prerendering page "/_global-error"'
  const memory = 'FATAL ERROR: JavaScript heap out of memory'
  expect(buildFailure([warning, page])).toBe(page)
  expect(buildFailure([warning, memory])).toBe(memory)
  expect(buildFailure(['Module not found'])).toBe('Module not found')
})

test('попытка чтения БД видна, даже если приложение обработало отказ подключения', () => {
  const dir = mkdtempSync(join(tmpdir(), 'no-db-'))
  try {
    const probe = join(dir, 'no-db.cjs')
    copyFileSync(join(import.meta.dir, 'local-build/no-db.cjs'), probe)
    const compiler = join(dir, 'compile.mjs')
    writeFileSync(compiler, "import net from 'node:net'; net.connect({host:'127.0.0.1',port:1}).on('error',()=>{})")
    const result = Bun.spawnSync(['node', '--require', probe, compiler], { cwd: dir })
    expect(readFileSync(join(dir, 'db-guard-active'), 'utf8')).toBe('node')
    expect(result.exitCode).toBe(0)
    expect(readFileSync(join(dir, 'db-attempt'), 'utf8')).toContain('127.0.0.1:1')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('в сборку комикса попадают только обычные WebP из дерева Git', () => {
  const page = 'uploads/comics/7-sester/biography-episode-01/page-01.webp'
  const cover = 'uploads/comics/7-sester/episode-01/cover.webp'
  const row = (path) => '100644 blob ' + 'a'.repeat(40) + '\t' + path
  expect(comicFiles([row(cover), row(page)])).toEqual([cover, page])
  for (
    const path of [
      'uploads/private.webp',
      page + '.js',
      page.replace('biography-episode-01', '..'),
      page.replace('7-sester', 'other'),
    ]
  ) {
    expect(() => comicFiles([row(path)])).toThrow()
  }
  expect(() => comicFiles([row(page).replace('100644', '120000')])).toThrow()
  expect(() => comicFiles([])).toThrow()
})

test('дополнительный лимит памяти нужен только автошколе', () => {
  expect(compilerHeap('driving-school')).toBe(5120)
  expect(compilerHeap('domwellbes')).toBe(3584)
})

test('контроль БД остаётся активным во всех сборках Node.js, включая тестовое зеркало', () => {
  const names = [...selectApps(['--both']), ...selectApps(['--third'])]
  expect(names.filter(guardsDatabase)).toHaveLength(29)
  expect(guardsDatabase('dashboard-agent')).toBe(false)
  expect(guardsDatabase('unknown')).toBe(false)
  expect(compilerOptions('blog', true)).toContain('--require=/work/no-db.cjs --require=/work/offline.cjs')
  expect(compilerOptions('driving-school', false)).toBe('--max-old-space-size=5120 --require=/work/no-db.cjs')
})

test('зависимости отдельных приложений не попадают в общий слой', () => {
  expect(applicationProfile('mugcup')).toEqual({ layer: 'mugcup-html', packages: ['cheerio'] })
  expect(applicationProfile('mandala')).toEqual({ layer: 'mandala-dom', packages: ['jsdom'] })
  expect(applicationProfile('studio')).toBeUndefined()
  expect(applicationProfile('../unsafe')).toBeUndefined()
})
