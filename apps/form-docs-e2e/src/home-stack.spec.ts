import { expect, test } from '@playwright/test'
for (const lang of ['ru', 'en']) {
  for (const width of [320, 390, 1366]) {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`${lang} ${width} ${colorScheme}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 })
        await page.emulateMedia({ colorScheme })
        await page.goto('/' + lang)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          lang === 'ru' ? 'Одна схема для полей и проверок' : 'One schema for fields and validation',
        )
        const select = page.getByRole('combobox', { name: lang === 'ru' ? 'Стек форм' : 'Forms stack' })
        await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme))
        await select.focus()
        await select.press('Tab')
        await select.selectOption('vue-headless')
        await expect(page.locator('main code').first()).toContainText('@letar/forms-vue')
        await expect(page.locator('main a[href*="quick-start"]').first()).toHaveAttribute(
          'href',
          /variant=vue-headless/,
        )
        await select.selectOption('angular')
        await expect(page.locator('main code').first()).toContainText('@letar/forms-angular')
        for (const key of ['install', 'demo', 'github']) {
          await expect(page.locator('[data-umami-event="docs-' + key + '"]')).toBeVisible()
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        if (width < 1000) {
          await page.locator('a[href="#workshop"]').press('Enter')
          await expect(page.locator('#workshop')).toBeInViewport()
        }
      })
    }
  }
}
