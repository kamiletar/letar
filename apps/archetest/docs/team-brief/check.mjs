import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium, webkit } from 'playwright'

const output = resolve(import.meta.dirname, '../../../../.claude/artifacts/archetest/AT-202')
await mkdir(output, { recursive: true })
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' })
    const errors = []
    page.setDefaultTimeout(3500)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (req) => errors.push(req.url()))
    page.on('request', (req) => {
      if (!req.url().startsWith('file:')) { errors.push(req.url()) }
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error') { errors.push(msg.text()) }
    })
    const find = (s) => page.locator(s)
    const click = (s) => find(s).click()
    const count = async (s, n) => assert.equal(await find(s).count(), n, s)
    const full = async () => {
      await count('input,form,textarea,dialog', 0)
      await count('select', 2)
      await count('#all [data-axis]', 27)
      await count('#both [data-axis]', 6)
      await count('#all .lines polygon', 3)
      await count('#both .lines polygon', 6)
      await count('tbody tr', 27)
      await count('.pair', 3)
      await count('.step', 3)
      await count('.gap', 1)
      assert.match(await find('tbody').textContent(), /0%/)
    }
    await page.goto(new URL('index.html', import.meta.url).href)
    await page.evaluate(() => document.fonts.ready)
    await full()
    assert.deepEqual(errors, [])
    for (const width of [320, 390, 740, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 920 })
      for (const lang of ['ru', 'en']) {
        for (const theme of ['night', 'paper']) {
          const meta = await page.evaluate(() => [document.documentElement.lang, document.body.dataset.horizon])
          assert.deepEqual(meta, [lang, theme])
          const name = engine.name() + '-' + width + '-' + lang + '-' + theme
          const overflow = async () =>
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, name)
          await overflow()
          const meets = await find('svg').evaluateAll((images) =>
            images.flatMap((svg) => {
              const rects = Array.from(svg.querySelectorAll('text')).map((el) => el.getBoundingClientRect())
              return rects.flatMap((r, i) =>
                rects.slice(i + 1).filter((o) =>
                  Math.min(r.right, o.right) - Math.max(r.left, o.left) > 1
                  && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 1
                ).map(() => i)
              )
            })
          )
          assert.deepEqual(meets, [], name)
          if (
            engine === chromium && [320, 1440].includes(width)
            && ((lang === 'ru' && theme === 'night') || (lang === 'en' && theme === 'paper'))
          ) {
            await page.screenshot({ path: resolve(output, name + '.png'), fullPage: true })
          }
          await click('summary')
          await overflow()
          await click('summary')
          await click('#theme')
        }
        await click('#language')
      }
    }
    assert.match(await find('[data-story="choice"] [data-code="ANT"]').innerText(), /готовность рисковать \(PSY\) 78%/)
    await click('[data-story="choice"] [data-code="ANT"]')
    assert.equal(await find('#scale-both').inputValue(), 'ANT')
    assert.equal(await find('#both .labels .picked').textContent(), 'PSY')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'scale-both')
    await click('[data-story="critique"] [data-code="AVD"]')
    assert.equal(await find('#scale-all').inputValue(), 'AVD')
    await find('#scale-all').selectOption('SAD')
    assert.equal(await find('#all .ira b').textContent(), '0%')
    await find('#toggle-lev').focus()
    await page.keyboard.press('Space')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'toggle-lev')
    await count('.pair', 1)
    await count('#analysis .lev, [data-layer=lev], .step', 0)
    assert.doesNotMatch(await find('#analysis').innerText(), /Лев/)
    await click('#language')
    await count('#all .lines polygon', 2)
    await click('#toggle-mia')
    await count('#practice:visible', 0)
    await click('#toggle-ira')
    await count('tbody tr, svg, #analysis button', 0)
    await count('#notice:visible', 1)
    for (const id of ['lev', 'ira', 'mia']) { await click('#toggle-' + id) }
    await full()
    // Только синтетические данные примера. Имитируем обновление профиля при открытом отчёте.
    await page.evaluate(() => {
      profiles.ira.relevantCounts.FAI = 3
      profiles.lev.normalized.ANT = 0
      render()
    })
    await count('[data-story=plan],.step', 0)
    await count('#both .ira .lines polygon', 1)
    await find('#scale-both').selectOption('FAI')
    assert.equal(await find('#both .ira b').textContent(), '—')
    await page.reload()
    await full()
    assert.deepEqual(errors, [])
    process.stdout.write(
      engine.name() + ' — 24 сочетания ширины, темы и языка, переключение шкал, фокус, отзыв и пересчёт прошли\n',
    )
  } finally {
    await browser.close()
  }
}
