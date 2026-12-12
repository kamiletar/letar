import assert from 'node:assert/strict'

const origin = 'https://kamikeythe.letar.best'
const base = process.argv[2] ?? origin
const paths = ['/', '/changelog/', '/privacy/']

// Локальную сборку проверяем с теми же абсолютными адресами, что и на боевом домене.
async function read(path) {
  const response = await fetch(new URL(path, base), { redirect: 'manual' })
  assert.equal(response.status, 200, path)
  assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /noindex/i)
  return response.text()
}

const sitemap = await read('/sitemap.xml')
assert.deepEqual(
  [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url).sort(),
  paths.map((path) => origin + path).sort(),
)
assert.ok((await read('/robots.txt')).includes('Sitemap: ' + origin + '/sitemap.xml'))
for (const path of paths) {
  const html = await read(path)
  const head = html.split('</head>')[0]
  assert.deepEqual([...head.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(([, url]) => url), [origin + path])
  assert.ok(head.includes('property="og:url" content="' + origin + path + '"'), path)
  assert.doesNotMatch(head, /<meta name="(?:robots|googlebot)" content="[^"]*noindex/i)
  assert.match(html, /<h1[ >]/)
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  assert.equal(schemas.some(([, json]) => JSON.parse(json)['@type'] === 'SoftwareApplication'), path === '/', path)
}
