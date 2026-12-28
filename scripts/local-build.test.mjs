import { expect, test } from 'bun:test'
import { cachedBuild, dependencies, forbidden, inputPath, runtimeRecipe, selectApps } from './local-build/plan.mjs'
import { resources } from './local-build/resources.mjs'

test('явная очередь без произвольных путей и повторов', () => {
  expect(selectApps(['--all'])).toHaveLength(10)
  expect(selectApps(['mera', 'mera'])).toEqual(['mera'])
  for (const x of [[], ['../apps'], ['--all', 'mera'], ['constructor'], ['mugcup']]) {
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
