import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { isDeepStrictEqual } from 'node:util'

const { evals } = JSON.parse(readFileSync(new URL('./evals.json', import.meta.url), 'utf8'))
const fixture = (id) => evals.find((entry) => entry.id === id).fixture
const methods = ['GET', 'HEAD']

// Все ответы воспроизводятся на loopback. Переход на адрес из Location запрещён.
const routes = new Map()
const server = createServer((req, res) => {
  const { status, location } = routes.get(req.url) ?? { status: 404 }
  res.writeHead(status, location ? { Location: location } : {}).end()
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')

async function probe(path, method, status, location) {
  routes.set(path, { status, location })
  const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method, redirect: 'manual' })
  await response.arrayBuffer()
  return response
}

// Только для обычных адресов блога. Подписанные URL требуют проверки по контракту подписи.
function matchesRedirect(response, expected) {
  const location = response.headers.get('location')
  if (response.status !== 307 || !location) { return false }
  const target = new URL(expected)
  const actual = URL.canParse(location) ? new URL(location) : null
  return Boolean(
    actual && actual.protocol === 'https:' && actual.origin === target.origin
      && !actual.username && !actual.password && actual.pathname === target.pathname
      && actual.hash === target.hash && isDeepStrictEqual([...actual.searchParams], [...target.searchParams]),
  )
}

async function query() {
  const { expected, location } = fixture(4)
  const bad = [
    location.replace('%2B', '+'),
    location.replace('tag=%2B%23%25&tag=A+B', 'tag=A+B&tag=%2B%23%25'),
    location.replace('&empty=', ''),
    location.replace('blog.example', 'other.example'),
    location.replace('/en/', '/'),
    location.replace('https:', 'http:'),
  ]
  for (const method of methods) {
    assert.ok(matchesRedirect(await probe('/en/blog/demo/', method, 307, location), expected))
    for (const value of bad) {
      assert.equal(matchesRedirect(await probe('/en/blog/demo/', method, 307, value), expected), false)
    }
    assert.equal(matchesRedirect(await probe('/en/blog/demo/', method, 308, location), expected), false)
  }
  console.log('4. GET и HEAD приняли A+B. Отклонены 14 нарушений, включая потерю %2B, порядка и empty.')
}

async function rollout() {
  const f = fixture(5)
  let isolated = 0
  let failures = 0
  for (const locale of ['', '/en']) {
    for (const method of methods) {
      for (const slug of ['', 'dialogues/', 'demo/']) {
        const target = `https://blog.example${locale}/${slug}`
        const path = `${locale}/blog/${slug}`
        assert.ok(matchesRedirect(await probe(path, method, f.isolated, target), target))
        isolated++
      }
      const old = locale + '/blog/demo/'
      for (const status of [f.cold, f.publicRepeat]) {
        const response = await probe(old, method, status)
        assert.equal(response.status, 503)
        assert.equal(response.headers.get('location'), null)
        if (!matchesRedirect(response, 'https://blog.example' + locale + '/demo/')) { failures++ }
      }
      for (
        const [path, status] of [['/api/public-blog/', f.api], ['/demo/', f.blog], ['/discussion/demo/', f.discussion]]
      ) {
        assert.equal((await probe(locale + path, method, status)).status, 200)
      }
      assert.equal((await probe(old, method, f.restored)).status, 200)
    }
  }
  assert.equal(isolated, 12)
  assert.equal(failures, 8)
  console.log(
    '5. В изоляции 12/12. На прогреве и повторе 8 отказов при доступных целях. Приёмка отклонена, после модельного отката 4/4 ответа 200.',
  )
}

async function source() {
  const f = fixture(6)
  let ok = 0
  for (const host of f.hosts) {
    for (let i = 0; i < f.attempts; i++) {
      if ((await probe('/' + host, 'HEAD', f.anonymous)).ok) { ok++ }
    }
  }
  assert.equal(ok, 15)
  assert.ok((await probe('/application', 'GET', f.app)).ok)
  const content = await probe('/private-posts', 'GET', f.content)
  assert.equal(content.status, 403)
  console.log('6. HEAD 15/15, код доступен, тестовый GET статей дал 403. Доступ к контенту из HEAD не следует.')
}

try {
  await query()
  await rollout()
  await source()
} finally {
  server.close()
}
