/// <reference lib="dom" />

import { expect, type Page } from '@playwright/test'
import { ILIA, test } from './instruction-fixture'
import { isLocalReportUrl, stageGuestReport } from './report-fixture'

test.use({
  trace: 'off',
  screenshot: 'off',
  video: 'off',
  reducedMotion: 'reduce',
  actionTimeout: 15000,
  locale: 'ru-RU',
})
test.setTimeout(100000)

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const edit = (page: Page, name: string) =>
  page.locator('[data-line="meaning"]').getByRole('button', { name, exact: true })
const marker = 'Сначала я могу не заметить, что меня задели. Иногда понимаю это позже.'

function guideTab(page: Page, ru: boolean) {
  return page.getByRole('navigation', { name: ru ? 'Разделы профиля' : 'Profile sections' })
    .getByRole('link', { name: ru ? 'Близким' : 'For others' })
}

for (const locale of ['ru', 'en'] as const) {
  const ru = locale === 'ru'

  test('AT-183 · личный черновик из гостевого результата ' + locale, async ({ page, baseURL }, info) => {
    test.skip(!isLocalReportUrl(baseURL), 'Только локальный стенд')
    await page.goto(ru ? '/' : '/en')
    await button(page, ru ? 'Только необходимые' : 'Necessary only').click()
    await stageGuestReport(page, locale)
    await page.locator('#archetest-landing a[href$="/test"], #archetest-landing a[href$="/test#quiz-results"]').click()
    await guideTab(page, ru).press('Enter')
    await button(page, ru ? 'Составить инструкцию' : 'Write my guide').press('Enter')
    const editor = page.locator('#my-instruction')
    const input = editor.locator('textarea')
    const value = (ru ? marker : 'I may only realise how I feel later.') + ' ' + 'X'.repeat(140)
    await edit(page, ru ? 'Изменить' : 'Edit').press('Enter')
    await expect(input).toBeFocused()
    await input.fill(value)
    await input.press('Escape')
    await expect(edit(page, ru ? 'Изменить' : 'Edit')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(input).not.toHaveValue(value)
    await input.fill(value)
    await button(page, ru ? 'Готово' : 'Done').press('Enter')
    await editor.locator('[data-line="help"] summary').press('Enter')
    await expect(editor.locator('[data-line="help"] details')).toContainText('AVD')
    for (const width of [320, 390, 768, 1320]) {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: width === 390 || width === 1320 ? 'dark' : 'light' })
      await expect.poll(() => editor.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
      if (width === 320 || width === 1320) {
        await editor.evaluate((node) => node.scrollIntoView({ block: 'start' }))
        await page.screenshot({ path: info.outputPath(locale + '-editor-' + width + '.png') })
      }
    }
    await button(page, ru ? 'Предпросмотр' : 'Preview').press('Enter')
    await expect(editor.locator('[data-instruction-reader]')).toHaveText(value)
    await expect(editor).not.toContainText(/AVD|ALX|SZD/)
    await button(page, ru ? 'К правкам' : 'Back to editing').press('Enter')
    await button(page, ru ? 'Коллеге' : 'Colleague').press('Enter')
    await expect(editor).not.toContainText(value)
    await button(page, ru ? 'Близкому' : 'Loved one').press('Enter')
    await expect(editor).toContainText(value)
  })
}

test('AT-187 · чужой черновик недоступен при сравнении, смене аккаунта и возврате', async ({ pair }) => {
  const { ilia, mira } = pair
  const leaks: string[] = []
  ilia.on('request', (req) => {
    if (req.postData()?.includes(marker) || req.url().includes(encodeURIComponent(marker))) { leaks.push(req.method()) }
  })
  await ilia.goto('/ru/profile')
  await button(ilia, 'Только необходимые').click()
  await guideTab(ilia, true).click()
  await button(ilia, 'Составить инструкцию').click()
  await edit(ilia, 'Изменить').click()
  await ilia.locator('#my-instruction textarea').fill(marker)
  await button(ilia, 'Готово').click()
  await button(ilia, 'Предпросмотр').click()
  await expect(ilia.locator('[data-instruction-reader]')).toHaveText(marker)
  await mira.goto('/en/together')
  await button(mira, 'Necessary only').click()
  await button(mira, ILIA + ' Compare profiles').click()
  await expect(mira.locator('#words')).toBeVisible()
  await expect(mira.locator('body')).not.toContainText(marker)
  expect(leaks).toHaveLength(0)

  await ilia.goto('/')
  await ilia.context().clearCookies()
  await ilia.context().addCookies(await mira.context().cookies())
  await ilia.goBack()
  await guideTab(ilia, true).click()
  await expect(ilia.locator('#my-instruction')).toBeVisible()
  await expect(ilia.locator('body')).not.toContainText(marker)
  await button(ilia, 'Составить инструкцию').click()
  await expect(ilia.locator('#my-instruction')).not.toContainText(marker)
  await ilia.context().clearCookies()
  await ilia.reload()
  await expect(ilia.locator('#my-instruction')).toHaveCount(0)
})
