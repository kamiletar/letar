import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const output = resolve(import.meta.dirname, '../../../../.claude/artifacts/archetest/AT-182')
await mkdir(output, { recursive: true })
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' })
  const errors = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') { errors.push(msg.text()) }
  })
  page.on('request', (request) => {
    if (!request.url().startsWith('file:')) { errors.push(request.url()) }
  })
  const find = (selector) => page.locator(selector)
  const shared = () => find('#shared').innerText()
  const select = (id) => find('#person').selectOption(id)
  const click = (id) => find('#' + id).click()
  const screenshot = (name) => page.screenshot({ path: resolve(output, 'team-' + name + '.png'), fullPage: true })

  async function layout(width, height) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.equal(
      await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--hz-speed').trim()),
      '0ms',
    )
    assert.equal(await page.evaluate(() => document.querySelectorAll('article').length), 6)
    assert.equal(await page.evaluate(() => document.querySelector('img').naturalWidth > 0), true)
    assert.deepEqual(
      await page.evaluate(() =>
        [...document.querySelectorAll('button, select, dialog')]
          .filter((node) => node.clientWidth && (node.scrollWidth > node.clientWidth + 1 || node.offsetHeight < 44))
          .map((node) => node.id || node.name)
      ),
      [],
    )
  }

  await page.goto(new URL('index.html', import.meta.url).href)
  await page.keyboard.press('Tab')
  assert.ok(await find('#theme:focus-visible').count())
  assert.equal(await find('#theme').evaluate((node) => getComputedStyle(node).outlineWidth), '3px')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  assert.ok(await find('#person:focus').count())
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  assert.ok(await find('dialog[open] select[name=meeting]:focus').count())
  await page.keyboard.press('Escape')
  assert.ok(await find('#edit:focus').count())

  for (const language of ['ru', 'en']) {
    if (language === 'en') { await click('language') }
    const ru = language === 'ru'
    const original = await shared()
    assert.match(original, /15:00/)
    assert.equal(await find('#meeting .status').innerText(), ru ? 'Расхождение' : 'Different needs')
    assert.equal(await find('#handoff .status').innerText(), ru ? 'Мало данных' : 'Not enough information')
    for (const theme of ['paper', 'night']) {
      if (theme === 'night') { await click('theme') }
      for (const width of [1280, 640, 320]) {
        await layout(width, 800)
        if (width !== 640) { await screenshot(language + '-' + theme + '-' + width) }
        await click('edit')
        await layout(width, 800)
        await click('cancel')
      }
    }
    await click('theme')
    await select('lev')
    assert.equal(await shared(), original)
    await click('edit')
    await find('select[name=focus]').selectOption('late')
    await find('select[name=meeting]').selectOption('am')
    await click('save')
    assert.equal(await find('#meeting .status').innerText(), ru ? 'Совпадение' : 'Match')
    await click('edit')
    await find('select[name=meeting]').selectOption('')
    await click('save')
    assert.equal(await find('#meeting .status').innerText(), ru ? 'Мало данных' : 'Not enough information')
    await click('reset')
    await click('edit')
    await find('select[name=reply]').selectOption('')
    await click('save')
    assert.doesNotMatch(await find('#meeting').innerText(), /15:00/)
    await click('reset')

    for (const id of ['lev', 'mia', 'ira']) {
      await select(id)
      await click('edit')
      await click('withdraw')
      const after = await shared()
      await select(id === 'ira' ? 'lev' : 'ira')
      assert.equal(await shared(), after)
      assert.equal(await find('#notice').innerText(), '')
      assert.doesNotMatch(after, /Ира|Мия|Лев|Ira|Mia|Lev|отозван|withdrawn/i)
      assert.doesNotMatch(await find('#meeting').innerText(), /15:00|17:00/)
      assert.equal(await find('#editor select').count(), 0)
      await select(id)
      await click('edit')
      assert.ok(await find('#editor select').evaluateAll((fields) => fields.every((field) => !field.value)))
      await click('cancel')
    }
    assert.doesNotMatch(await shared(), /\d\d:00|чат|chat|документ|document/)
    await click('reset')
    assert.equal(await shared(), original)
  }
  await page.emulateMedia({ forcedColors: 'active' })
  await layout(320, 640)
  assert.deepEqual(errors, [])
  console.log('Chromium · file: · RU/EN · 320/640/1280 · обе темы · клавиатура · отзыв и смена роли · без сети')
} finally {
  await browser.close()
}
