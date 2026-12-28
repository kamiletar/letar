import assert from 'node:assert/strict'
import test from 'node:test'
import { addresses, listRouters, reconcile } from './www.mjs'

const ip = '192.0.2.1'
const local = async () => [ip]

test('Traefik возвращает X-Next-Page: 1 после последней страницы', async () => {
  const result = await listRouters(async (url) => {
    const page = Number(new URL(url).searchParams.get('page'))
    assert.ok(page <= 2)
    return Response.json([page], { headers: { 'X-Next-Page': page === 1 ? '2' : '1' } })
  })
  assert.deepEqual(result, [1, 2])
})
const site = {
  status: 'enabled',
  entryPoints: ['websecure'],
  tls: {},
  name: 'site@docker',
  rule: 'Host(`example.org`) || HostRegexp(`^[a-z0-9-]+[.]example[.]org$`)',
}

test('точный www выше wildcard, с отдельным TLS и сохранением пути и запроса', async () => {
  const { http } = await reconcile([site, site], local, [ip])
  const [router] = Object.values(http.routers)
  assert.equal(Object.keys(http.routers).length, 1)
  assert.equal(router.rule, 'Host(`www.example.org`)')
  assert.ok(router.priority > site.rule.length)
  assert.equal(router.tls.certResolver, 'http')
  assert.equal(router.service, 'noop@internal')
  const { redirectRegex: redirect } = http.middlewares[router.middlewares[0]]
  assert.equal(redirect.permanent, true)
  const regex = new RegExp(redirect.regex.replace('(?i)', ''), 'i')
  assert.equal(
    'https://WWW.example.org:443/a%20b?q=1&x=2'.replace(regex, redirect.replacement),
    'https://example.org/a%20b?q=1&x=2',
  )
})

test('явные HTTPS-домены, включая поддомены и punycode, без повторного www', async () => {
  const routers = [
    { ...site, rule: 'Host(`xn--e1afmkfd.xn--p1ai`)', name: 'idn@file' },
    { ...site, rule: 'Host(`app.example.org`) || Host(`www.example.org`)' },
    { ...site, status: 'disabled' },
    { ...site, tls: undefined },
    { ...site, rule: '!Host(`example.org`)' },
    { ...site, name: 'generated@http' },
  ]
  const result = await reconcile(routers, local, [ip])
  assert.deepEqual(Object.values(result.http.routers).map((r) => r.rule).sort(), [
    'Host(`www.app.example.org`)',
    'Host(`www.xn--e1afmkfd.xn--p1ai`)',
  ])
})

test('разрешённый IPv6, вложенное имя с CR из Compose и безопасная цель редиректа', async () => {
  const v6 = '2001:db8::1'
  const routers = [
    'Demo.App.example.org\r',
    'WWW.app.example.org',
    'bad..example.org',
    '*.example.org',
    '-app.example.org',
    'bad\rapp.example.org',
    'localhost',
  ].map((host) => ({ ...site, rule: 'Host(`' + host + '`)' }))
  const lookup = async (host) => host.startsWith('www.') ? [v6] : [ip, v6]
  const { http } = await reconcile(routers, lookup, [ip, v6])
  assert.deepEqual(Object.keys(http.routers), ['www-demo.app.example.org'])
  assert.equal(Object.values(http.middlewares)[0].redirectRegex.replacement, 'https://demo.app.example.org$1')
  assert.deepEqual((await reconcile(routers, lookup, [ip])).http.routers, {})
})

test('сбой DNS сохраняет маршрут, снятие DNS, чужой адрес или удаление сайта убирает его', async () => {
  const active = await reconcile([site], local, [ip])
  const failed = async () => {
    throw new Error('timeout')
  }
  assert.deepEqual(await reconcile([site], failed, [ip], active), active)
  for (
    const lookup of [
      async () => [],
      async () => [ip, '2001:db8::1'],
      async (name) => name.startsWith('www.') ? [ip] : [],
    ]
  ) {
    assert.deepEqual((await reconcile([site], lookup, [ip], active)).http.routers, {})
  }
  assert.deepEqual((await reconcile([], local, [ip], active)).http.routers, {})
})

test('отличает отсутствие записей от временных ошибок резолвера', async () => {
  const error = (code) => async () => {
    throw Object.assign(new Error(), { code })
  }
  assert.deepEqual(await addresses('example.org', local, error('ENODATA')), [ip])
  assert.deepEqual(await addresses('example.org', error('ENOTFOUND'), error('ENOTFOUND')), [])
  await assert.rejects(addresses('example.org', local, error('ESERVFAIL')))
})
