import { expect, type Locator } from '@playwright/test'
import { test } from './instruction-fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off', locale: 'ru-RU' })
test.setTimeout(120000)
test.skip(process.env['ARCHETEST_DEMO_CAPTURE'] !== '1', 'Только для локальной съёмки AT-061')

test('AT-061 · от гипотезы Миры до общей договорённости', async ({ browser, pair, baseURL }, info) => {
  const words = 'После паузы мне легче ответить, чем начать разговор.'
  async function shot(target: Locator, name: string) {
    await target.page().evaluate(async () => {
      await document.fonts.ready
    })
    await target.screenshot({
      path: info.outputPath(name + '.png'),
      animations: 'disabled',
      style: 'nextjs-portal { display: none !important }',
    })
  }
  const options = { baseURL, locale: 'ru-RU', viewport: { width: 360, height: 960 }, deviceScaleFactor: 4 }
  const author = await browser.newContext({ ...options, storageState: await pair.mira.context().storageState() })
  const peer = await browser.newContext({ ...options, storageState: await pair.ilia.context().storageState() })
  try {
    const mira = await author.newPage()
    const ilia = await peer.newPage()
    await mira.goto('/ru/profile')
    const button = (name: string) => mira.getByRole('button', { name, exact: true })
    await button('Только необходимые').click()
    await mira.getByRole('navigation', { name: 'Разделы профиля' }).getByRole('link', { name: 'Близким' }).click()
    const guide = mira.locator('#my-instruction')
    await expect(button('Составить инструкцию')).toBeVisible()
    await shot(guide, 'start')
    await button('Составить инструкцию').click()
    const line = mira.locator('[data-line="reply"]')
    const edit = line.getByRole('button', { name: 'Изменить' })
    await expect(edit).toBeEnabled()
    await shot(line, 'draft')
    await line.locator('summary').click()
    await shot(line, 'basis')
    await line.locator('summary').click()
    await edit.click()
    for (const part of ['После паузы', 'После паузы мне легче ответить,', words]) {
      await line.locator('textarea').fill(part)
      await shot(line, 'edit-' + part.length)
    }
    await button('Готово').click()
    await button('Сохранить версию').click()
    await expect(guide).toContainText('Версия сохранена')
    await shot(line, 'chosen')
    await shot(button('Предпросмотр').locator('..'), 'preview-button')
    await button('Предпросмотр').click()
    await expect(guide.locator('[data-instruction-reader]')).toHaveText(words)
    await expect(mira.getByLabel('Кому открыть')).toBeVisible()
    await shot(guide, 'preview')
    await mira.getByLabel('Кому открыть').selectOption({ index: 1 })
    const share = button('Открыть выбранный текст · Илья')
    await shot(share, 'share')
    await share.click()
    await expect(guide).toContainText('Доступ открыт')
    for (const [page, name] of [[ilia, 'Мира'], [mira, 'Илья']] as const) {
      await page.goto('/ru/together')
      if (page === ilia) { await page.getByRole('button', { name: 'Только необходимые' }).click() }
      await page.getByRole('button', { name: name + ' Сравнить профили', exact: true }).click()
      const report = page.locator('[data-instruction-shared]')
      await expect(report.locator('blockquote')).toHaveText(words, { timeout: 16000 })
      await shot(report, page === ilia ? 'reader' : 'author')
      await report.getByRole('button', { name: 'Принять предложение' }).click()
      if (page === ilia) { await expect(report).toContainText('Только вы приняли предложение.') }
    }
    await expect(ilia.locator('[data-instruction-shared]')).toContainText('Вы оба согласились.', { timeout: 16000 })
    await shot(ilia.locator('[data-plan]'), 'plan')
  } finally {
    await Promise.all([author.close(), peer.close()])
  }
})
