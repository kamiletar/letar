import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const baseUrl = process.argv[2]

if (!baseUrl) {
  throw new Error('Укажите адрес локальной production-сборки в первом аргументе')
}

function request(path, method = 'GET') {
  return fetch(new URL(path, baseUrl), { method, redirect: 'manual', signal: AbortSignal.timeout(15_000) })
}

for (const path of ['/at215-missing-page.html', '/en/at215-missing-page.html']) {
  test(`GET и HEAD ${path} возвращают 404 без индексации`, async () => {
    const [get, head] = await Promise.all([request(path), request(path, 'HEAD')])
    assert.equal(get.status, 404, `GET ${path}`)
    assert.equal(head.status, 404, `HEAD ${path}`)

    const markup = await get.text()
    assert.doesNotMatch(markup, /<html\b[^>]*\blang="[^"]*\.html"/i)
    const robots = markup.match(/<meta\b[^>]*name="robots"[^>]*>/gi) ?? []
    assert.match([get.headers.get('x-robots-tag'), ...robots].join('\n'), /\bnoindex\b/i)
    assert.doesNotMatch(markup, /<meta\b[^>]*name="robots"[^>]*content="index\b/i)
  })
}

test('HTML Вебмастера совпадает с файлом из public', async () => {
  const path = '/yandex_ce33039918672dec.html'
  const [get, head, original] = await Promise.all([
    request(path),
    request(path, 'HEAD'),
    readFile(new URL(`../public${path}`, import.meta.url)),
  ])
  assert.equal(get.status, 200, `GET ${path}`)
  assert.equal(head.status, 200, `HEAD ${path}`)
  assert.deepEqual(Buffer.from(await get.arrayBuffer()), original)
})

for (
  const [path, content] of [
    ['/', /<html\b[^>]*\blang="ru"/i],
    ['/en', /<html\b[^>]*\blang="en"/i],
    ['/robots.txt', /^User-agent: \*/mi],
    ['/sitemap.xml', /<urlset\b/],
    ['/sign-in', /<html\b/i],
  ]
) {
  test(`GET ${path} возвращает ожидаемое содержимое`, async () => {
    const response = await request(path)
    assert.equal(response.status, 200)
    assert.match(await response.text(), content)
  })
}

for (const [path, destination] of [['/express', '/test'], ['/ru/express', '/test'], ['/en/express', '/en/test']]) {
  test(`QR-ссылка ${path} ведёт на ${destination} за один переход`, async () => {
    const response = await request(`${path}?kiosk=1&utm_source=qr`)
    assert.equal(response.status, 308)
    const location = response.headers.get('location')
    assert.ok(location)
    assert.equal(new URL(location, baseUrl).href, new URL(`${destination}?utm_source=qr`, baseUrl).href)

    const target = await request(`${destination}?utm_source=qr`)
    assert.equal(target.status, 200)
  })
}
