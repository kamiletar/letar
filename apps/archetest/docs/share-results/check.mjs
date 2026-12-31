import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
const url = new URL('./index.html', import.meta.url)
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch()
  try {
    for (const width of [320, 390, 1280, 1440]) {
      const narrow = width <= 800
      const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' })
      page.setDefaultTimeout(3000)
      const errors = []
      page.on('pageerror', (e) => errors.push(String(e)))
      page.on('request', (r) => {
        if (!r.url().startsWith('file:')) { errors.push(r.url()) }
      })
      // В тесте не меняем системный буфер обмена.
      await page.addInitScript(() =>
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            writeText: async (text) => {
              window.copied = text
            },
          },
        })
      )
      await page.goto(url.href)
      const el = (q) => page.locator(q)
      const click = async (id) => {
        await el('[data-go="' + id + '"]:visible').first().click()
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          id + ' overflow ' + width,
        )
      }
      const body = () => el('body').innerText()
      assert.equal(await el('[data-go="modeA"],[data-go="modeB"]').count(), 0)
      const resize = async (size) => {
        await page.setViewportSize({ width: size, height: 850 })
        if (await el('main .grid:not(.printable)').count()) {
          await el(size <= 800 ? '.steps' : '.side').waitFor({ state: 'visible' })
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
      await click('menu')
      await click('contrast')
      await click('dark')
      await click('lang')
      await click('close')
      assert.match(await body(), /Sign in/)
      await click('menu')
      await click('lang')
      await click('auto')
      await click('close')
      await click('share')
      await click('link')
      if (narrow) { await click('next') }
      else { await click('parts') }
      await click('friends')
      await click('preview')
      assert.match(await body(), /перешлют/)
      assert.equal(await el('[data-field]').count(), 2)
      assert.equal(await el('[data-go="copy"]').count(), 0)
      const report = await el('article').innerText()
      await resize(narrow ? 1280 : 320)
      assert.equal(await el('article').innerText(), report)
      await resize(width)
      await click('menu')
      await el('dialog [data-go="info5"]').click()
      await el('dialog [data-go="signin"]').click()
      await page.keyboard.press('Escape')
      assert.equal(await el('article').innerText(), report)
      await click('signin')
      await click('enter')
      assert.equal(await el('article').innerText(), report)
      await click('issue')
      await click('copy')
      assert.match(await body(), /\.invalid/)
      assert.equal(await page.evaluate(() => window.copied), 'https://demo.invalid/report/1')
      await click('view0')
      assert.equal(await el('article').innerText(), report)
      await click('manage')
      await click('home')
      await click('profile')
      await click('share')
      await click('contacts')
      await click('person0')
      await click('person1')
      if (narrow) { await click('next') }
      else { await click('parts') }
      await click('clear')
      assert.equal(await el('[data-go="preview"]').isDisabled(), true)
      await click('all')
      if (!narrow) { await click('time') }
      await click('term3')
      // Два адресата, полный состав и бессрочная выдача переживают смену компоновки.
      for (const w of narrow ? [801, 800, width] : [800, 801, width]) {
        await resize(w)
        assert.equal(await el('[data-go="term3"]:visible').getAttribute('aria-pressed'), 'true')
        assert.match(await body(), /Алексей, Мира/)
      }
      await click('preview')
      await click('issue')
      await click('revoke1')
      await click('confirm')
      assert.equal(await el('[data-go="view1"]').count(), 0)
      await click('view2')
      assert.equal(await el('[data-field]').count(), 5)
      const snapshot = await el('article').innerText()
      assert.match(snapshot, /80%/)
      await click('manage')
      await click('advance')
      assert.equal(await el('[data-go="view0"]').count(), 0)
      await click('home')
      await click('profile')
      await click('share')
      await click('link')
      if (narrow) { await click('next') }
      else { await click('parts') }
      await click('all')
      if (!narrow) { await click('time') }
      await click('term1')
      await click('live')
      await click('allow')
      await resize(narrow ? 1440 : 390)
      assert.equal(await el('[data-go="live"]:visible').getAttribute('aria-pressed'), 'true')
      assert.equal(await el('[data-go="term1"]:visible').getAttribute('aria-pressed'), 'true')
      await resize(width)
      await click('preview')
      await click('issue')
      await click('update')
      await click('view3')
      assert.match(await el('article').innerText(), /68%/)
      await click('manage')
      await click('view2')
      assert.equal(await el('article').innerText(), snapshot)
      await click('manage')
      await click('home')
      await click('sparse')
      await click('share')
      await click('contacts')
      assert.match(await body(), /Нет контактов/)
      assert.equal(await el('[data-go="link"]').first().getAttribute('aria-pressed'), 'false')
      await click('link')
      if (narrow) { await click('next') }
      else { await click('parts') }
      await click('all')
      await click('preview')
      assert.equal(await el('[data-field]').count(), 1)
      assert.deepEqual(errors, [])
      console.log(engine.name(), width, 'OK')
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
