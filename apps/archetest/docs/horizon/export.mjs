// Автономный справочник, проверка примеров и печать одним запуском из корня Letar.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const root = import.meta.dirname
const out = resolve(root, '../../../../.claude/artifacts/archetest/AT-205')
const read = (name) => readFileSync(resolve(root, name), 'utf8')
const mime = { svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' }
const inline = (name) => {
  const type = mime[name.split('.').pop()]
  assert.ok(type, 'Неизвестный ресурс ' + name)
  return 'data:' + type + ';base64,' + readFileSync(resolve(root, name)).toString('base64')
}

function styles(name) {
  const local = (url) => resolve(root, dirname(name), url)
  return read(name)
    .replace(/@import\s+['"]([^'"]+)['"];/g, (_, url) => styles(local(url)))
    .replace(
      /url\(['"]?([^)'"]+)['"]?\)/g,
      (full, url) => url.startsWith('data:') ? full : 'url(' + inline(local(url)) + ')',
    )
}

const licenses = ['CormorantGaramond', 'Inter'].map((name) =>
  read('../../src/theme/horizon/fonts/OFL-' + name + '.txt')
)
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, name) => '<style>' + styles(name) + '</style>')
  .replace(/(src|href)="([^"]+\.svg)"/g, (_, attr, url) => attr + '="' + inline(url) + '"')
  .replace('<script src="guide.js" defer></script>', '')
  .replace('</body>', () => '<script>\n' + read('guide.js') + '\n</script>\n</body>')
  .replace('</head>', () => '<!--\n' + licenses.join('\n') + '\n-->\n</head>')

mkdirSync(out, { recursive: true })
const file = resolve(out, 'Horizon.html')
writeFileSync(file, html)
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 850 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) { errors.push(request.url()) }
  })
  await page.goto(pathToFileURL(file).href)
  await page.evaluate(() => document.fonts.ready)
  await page.emulateMedia({ media: 'print' })
  assert.equal(await page.locator('.sheet').count(), 10)
  assert.deepEqual(
    await page.locator('.sheet').evaluateAll((sheets) =>
      sheets.filter((sheet) => sheet.scrollHeight > sheet.clientHeight).map((sheet) => sheet.id)
    ),
    [],
    'Проверьте высоту печатных страниц',
  )
  await page.pdf({
    path: resolve(out, 'Horizon.pdf'),
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: true,
  })
  await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' })
  for (const width of [1440, 1024, 768, 740, 390, 320]) {
    await page.setViewportSize({ width, height: 860 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
  }
  assert.equal(await page.locator('.paint b').first().innerText(), '#0A1224')
  await page.locator('#theme [value="night"]').check()
  assert.equal(await page.locator('#controls').getAttribute('data-horizon'), 'night')
  await page.emulateMedia({ colorScheme: 'light' })
  await page.locator('#theme [value="auto"]').check()
  assert.equal(await page.locator('#controls').getAttribute('data-horizon'), 'paper')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.waitForSelector('#controls[data-horizon="night"]')
  assert.equal(await page.locator('#controls').getAttribute('data-horizon'), 'night')
  await page.locator('[data-plot=triad]').focus()
  await page.keyboard.press('Space')
  await page.locator('#axis').selectOption('KAN')
  assert.equal(await page.locator('#diagram polygon').count(), 4)
  assert.match(await page.locator('#value').innerText(), /Кантианство/)
  await page.locator('summary').click()
  assert.equal(await page.locator('#rows tr').count(), 8)
  await page.locator('[data-plot=radar]').click()
  assert.equal(await page.locator('#rows tr').count(), 10)
  assert.deepEqual(errors, [])
  process.stdout.write('Автономный HTML и PDF в ' + out + '\n')
} finally {
  await browser.close()
}
