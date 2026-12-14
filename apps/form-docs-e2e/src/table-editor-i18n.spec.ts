import { expect, test } from '@playwright/test'

const locales = {
  ru: { add: '+ Добавить товар', remove: 'Удалить', removeWide: 'Удалить строку' },
  en: { add: '+ Add item', remove: 'Delete', removeWide: 'Delete row' },
} as const

for (const [locale, labels] of Object.entries(locales)) {
  for (const width of [390, 1366]) {
    test(`TableEditor: одна кнопка добавления на ${width} px (${locale})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const response = await page.goto(`/demo/table-editor?lang=${locale}`)
      expect(response?.ok()).toBe(true)
      await expect(page.locator(`[data-demo-ready][lang="${locale}"]`)).toBeVisible()

      const add = page.getByRole('button', { name: labels.add, exact: true })
      const remove = page.getByRole('button', {
        name: width === 390 ? labels.remove : labels.removeWide,
        exact: true,
      })
      await expect(remove).toHaveCount(2)
      await expect(add).toHaveCount(1)
      await add.press('Enter')
      await expect(remove).toHaveCount(3)
    })
  }
}
