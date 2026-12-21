import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium, webkit } from 'playwright'

const output = resolve(import.meta.dirname, '../../../../.claude/artifacts/archetest/AT-250')
await mkdir(output, { recursive: true })
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('requestfailed', (request) => errors.push(request.url()))
    page.on('request', (request) => {
      if (!request.url().startsWith('file:')) { errors.push(request.url()) }
    })
    page.on('console', (message) => {
      if (message.type() === 'error') { errors.push(message.text()) }
    })
    page.setDefaultTimeout(3500)
    const find = (selector) => page.locator(selector)
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 860 })
      await page.goto(new URL('index.html', import.meta.url).href)
      await page.evaluate(() => document.fonts.ready)
      await fits()
      await find('header a').focus()
      await page.keyboard.press('Enter')
      assert.equal(new URL(page.url()).hash, '#partner')
      await page.evaluate(() => window.scrollTo(0, 0))
      // Скриншот Playwright в WebKit внедряет стили, запрещённые локальной CSP.
      if (engine === chromium) {
        await page.screenshot({ path: resolve(output, engine.name() + '-' + width + '.png'), fullPage: true })
      }
      await find('summary').click()
      const choices = find('#situations button')
      assert.equal(await choices.count(), 3)
      for (let i = 0; i < 3; i++) {
        await choices.nth(i).click()
        const inputs = find('#axes input')
        const full = await find('article').innerText()
        assert.ok((await find('#suggestion').innerText()).includes(await choices.nth(i).innerText()))
        assert.equal(await find('blockquote').count(), 1)
        await fits()
        for (const j of [0, 1]) {
          await inputs.nth(j).focus()
          await page.keyboard.press('Space')
          assert.equal(await find('blockquote').count(), 0)
          assert.equal(await find('#suggestion').textContent(), '')
          assert.equal(await find('#history p').count(), 2)
          const name = await find('#axes span').nth(j).evaluate((node) => node.firstChild.textContent)
          assert.ok(!(await find('#history').innerText()).includes(name))
          await inputs.nth(1 - j).uncheck()
          assert.match(await find('article').innerText(), /Обе шкалы отключены/)
          await inputs.nth(1 - j).check()
          await inputs.nth(j).check()
          assert.equal(await find('article').innerText(), full)
        }
      }
      assert.match(await find('#suggestion').innerText(), /Личная подсказка из разбора/)
      assert.equal(await find('#partner h3').filter({ hasText: 'Личные заметки автора' }).count(), 1)
      assert.equal(await find('#partner h3').filter({ hasText: 'Что мог бы увидеть собеседник' }).count(), 1)
      const previews = [
        ['Из недавних находок есть что-то, чем тебе хочется поделиться?', 'если обоим хочется'],
        ['Как нам договориться о передышке, если у обоих выдалась тяжёлая неделя?', 'когда можем подменить друг друга'],
      ]
      for (const i of [0, 1, 0]) {
        await find('#examples button').nth(i).click()
        assert.equal(await find('#include').isChecked(), false)
        assert.match(await find('#preview').innerText(), /Собеседнику ничего не показано/)
        const include = find('#include')
        await include.focus()
        await page.keyboard.press('Space')
        assert.equal(await find('#preview p').count(), 2)
        const [phrase, topic] = await find('#preview p').allTextContents()
        assert.ok(phrase.includes(previews[i][1]))
        assert.equal(topic, previews[i][0])
        const preview = await find('#preview').innerText()
        assert.ok(!preview.includes(await find('#suggestion .hz-lead').innerText()))
        for (const note of await find('dd').allTextContents()) { assert.ok(!preview.includes(note)) }
        await fits()
      }
      await find('#include').uncheck()
      assert.equal(await find('#preview p').count(), 1)
      assert.match(await find('#preview').innerText(), /Собеседнику ничего не показано/)
      assert.deepEqual(errors, [])
      process.stdout.write(engine.name() + ' ' + width + ' OK\n')
    }
  } finally {
    await browser.close()
  }
}
