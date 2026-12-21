/// <reference lib="dom" />
import { expect } from '@playwright/test'
import { test } from './instruction-fixture'

test.use({
  trace: 'off',
  screenshot: 'off',
  video: 'off',
  reducedMotion: 'reduce',
  actionTimeout: 12000,
  locale: 'ru-RU',
})
test.setTimeout(120000)

test('Инструкция по профилю, отдельный текст адресату и отзыв', async ({ pair: { ilia: page } }, info) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/ru/profile')
  await page.getByRole('button', { name: 'Только необходимые', exact: true }).click()
  const link = page.getByRole('navigation', { name: 'Разделы профиля' }).getByRole('link', { name: 'Близким' })
  await link.press('Enter')
  await expect(page.locator('#my-instruction .guide-intro')).toBeVisible({ timeout: 20000 })
  await page.locator('header a[href$="/guide"]').first().click()
  await expect(page).toHaveURL(/\/guide$/)
  const reader = page.locator('.guide-reader')
  const chapter = reader.locator('[data-guide-chapter]').first()
  await expect(chapter).toBeVisible()
  await expect(reader.getByText('Что ещё можно уточнить')).toBeVisible({ timeout: 20000 })
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 870 })
    await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light' })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      1,
    )
    await page.screenshot({ path: info.outputPath('guide-' + width + '.png') })
  }
  await chapter.locator('summary').first().press('Enter')
  await expect(chapter.getByText(/По ответам/)).toBeVisible()
  const phrase = 'Удобнее всего мне сначала записать мысль.'
  await chapter.getByText('Написать по-своему').click()
  await chapter.getByRole('textbox').fill(phrase)
  await chapter.getByText('Применить').click()
  const save = reader.getByRole('button', { name: 'Сохранить личную версию' })
  await save.click()
  await expect(save).toBeDisabled()
  await expect(reader.getByText(/Личные версии/)).toBeVisible()
  await page.reload()
  await expect(chapter).toContainText(phrase)
  await reader.getByRole('button', { name: 'Для близкого' }).click()
  await expect(chapter).toBeVisible()
  await expect(reader).not.toContainText(phrase)
  await save.click()
  await expect(reader.getByText(/Личные версии/)).toBeVisible()
  const contacts = reader.locator('select')
  await contacts.selectOption({ index: 1 })
  await reader.getByText('Предпросмотр для контакта').click()
  await reader.getByRole('button', { name: /Открыть этот текст/ }).click()
  const publication = reader.locator('summary').filter({ hasText: 'Доступ открыт' })
  await publication.click()
  await reader.getByRole('button', { name: 'Отозвать доступ' }).click()
  await expect(publication).toHaveCount(0)
  await reader.getByText('Сохранить текст или PDF').click()
  const preview = reader.locator('.guide-export .hz-panel')
  await expect(preview).not.toContainText(phrase)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text
        },
      },
    })
  })
  await reader.getByRole('button', { name: 'Скопировать текст' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-copied', (await preview.textContent())!)
  await page.evaluate(() => {
    window.print = () => {
      window.dispatchEvent(new Event('beforeprint'))
    }
  })
  await reader.getByRole('button', { name: 'Печать / PDF' }).click()
  await expect(page.locator('[data-instruction-print]')).toHaveText((await preview.innerText()).replaceAll('\n\n', ''))
  if (info.project.name === 'chromium') {
    await page.pdf({ path: info.outputPath('guide.pdf'), preferCSSPageSize: true })
  }
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await expect(page.locator('[data-instruction-print]')).toHaveCount(0)
})
