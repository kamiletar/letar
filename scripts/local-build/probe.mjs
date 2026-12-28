// Проверка из отдельного контейнера с общим loopback, без публикации порта.
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
const [name, port] = process.argv.slice(2)
const origin = 'http://127.0.0.1:' + port
async function get(path, redirects = 4) {
  const url = new URL(path, origin)
  assert.equal(url.origin, origin)
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10000) })
  if ([301, 302, 307, 308].includes(response.status) && redirects) {
    assert.ok(response.headers.has('location'), 'Редирект без Location')
    assert.ok(!url.pathname.startsWith('/_next/static/'), 'Редирект статического ресурса')
    return get(new URL(response.headers.get('location'), url), redirects - 1)
  }
  assert.equal(response.status, 200, path + ' HTTP ' + response.status)
  const type = response.headers.get('content-type') ?? ''
  if (url.pathname.endsWith('.js')) { assert.match(type, /javascript/i, path) }
  if (url.pathname.endsWith('.css')) { assert.match(type, /text\/css/i, path) }
  const data = Buffer.from(await response.arrayBuffer())
  assert.ok(data.length > 0, path)
  if (url.pathname.endsWith('.png') || url.pathname.includes('/opengraph-image')) {
    assert.equal(data.toString('hex', 0, 8), '89504e470d0a1a0a', path)
  }
  return data
}
const agent = name === 'dashboard-agent'
let body
for (let attempt = 0; attempt < 30; attempt++) {
  try {
    body = await get(agent ? '/health' : '/')
    break
  } catch (error) {
    if (error.cause?.code !== 'ECONNREFUSED' || attempt === 29) { throw error }
    await delay(500)
  }
}
if (agent) {
  assert.equal(JSON.parse(body).status, 'ok')
  console.log('GET /health 200, status=ok')
} else {
  const html = body.toString()
  assert.match(html, /<html[\s>]/i)
  assert.doesNotMatch(html, /__next_error__/)
  const links = [...new Set(Array.from(html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g), (m) => m[1]))]
  if (name !== 'greenway') { assert.ok(links.some((link) => link.includes('.js')), 'Нет клиентского JS') }
  for (const path of links) { await get(path) }
  if (name === 'mandala') {
    const manifest = JSON.parse((await get('/api/precache-manifest/')).toString())
    assert.ok(!Object.hasOwn(manifest, 'error'), 'Манифест вернул запасной ответ без БД')
    assert.ok(manifest.pages.includes('/mandalas/') && manifest.pages.includes('/shop/'))
    assert.equal(manifest.stats.pagesCount, manifest.pages.length)
    assert.equal(manifest.stats.imagesCount, manifest.images.length)
    console.log('Манифест офлайн-режима 200, страниц', manifest.pages.length)
  }
  if (name === 'aprel8008') {
    const cover = await get('/api/files/comics/7-sester/episode-01/cover.webp')
    assert.equal(cover.toString('ascii', 8, 12), 'WEBP')
    console.log('Обложка комикса WebP', cover.length)
  }
  if (name === 'kami') {
    for (const path of ['/ru/audio/', '/ru/skills/']) {
      const page = (await get(path)).toString()
      assert.match(page, /<html[\s>]/i)
      assert.doesNotMatch(page, /__next_error__/)
      console.log(path, 200)
    }
  }
  if (name === 'dsperevod' || name === 'grandslamcup') {
    const sitemap = (await get('/sitemap.xml')).toString()
    assert.match(sitemap, /<urlset[\s>]/i)
    console.log('/sitemap.xml', 200)
  }
  if (name === 'blog') {
    assert.ok(html.includes('href="/local-check/"'), 'Не найдена ссылка на тестовую публикацию')
    for (
      const [path, content] of [['/local-check/', 'Локальный выпуск прочитан без сети.'], [
        '/en/local-check/',
        'Offline mirror content loaded.',
      ]]
    ) {
      const article = (await get(path)).toString()
      assert.ok(article.includes('<p>' + content + '</p>'), 'Нет текста зеркала на ' + path)
      assert.doesNotMatch(article, /__next_error__/)
    }
    console.log('Зеркало блога: статья ru/en 200')
  }
  if (name === 'letar-landing') {
    for (const path of ['/privacy/', '/sitemap.xml', '/robots.txt', '/opengraph-image/']) {
      await get(path)
    }
  }
  if (name === 'pravda') { await get('/og/home.png') }
  console.log(
    'GET / 200, байт',
    body.length,
    'ресурсов',
    links.length,
    'заголовок',
    html.match(/<title[^>]*>(.*?)<\/title>/i)?.[1],
  )
}
