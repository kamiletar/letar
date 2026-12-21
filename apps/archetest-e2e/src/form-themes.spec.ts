/// <reference lib="dom" />

import { expect, test } from '@playwright/test'
import { isLocalReportUrl } from './report-fixture'

for (const width of [390, 1440]) {
  test(`AT-261: форма заявки меняет тему без потери данных при ширине ${width} px`, async ({ page, baseURL }) => {
    test.skip(!isLocalReportUrl(baseURL), 'Проверка формы только на локальном сервере')
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
    await page.goto(width === 390 ? '/for-professionals' : '/en/for-professionals')
    const form = page.locator('#lead form')
    const submit = form.locator('button[type="submit"]')
    const consent = form.getByRole('checkbox')
    const box = form.locator('.chakra-checkbox__control')
    const name = form.locator('[data-field-name="name"]')
    await name.fill('Мира')
    for (const scheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      const dark = scheme === 'dark'
      const action = dark ? 'rgb(255, 200, 153)' : 'rgb(137, 68, 49)'
      const ink = dark ? 'rgb(35, 24, 37)' : 'rgb(255, 247, 233)'
      const panel = dark ? 'rgb(21, 34, 59)' : 'rgb(241, 234, 223)'
      await expect(name).toHaveValue('Мира')
      await expect(name).toHaveCSS('background-color', panel)
      await expect(submit).toBeDisabled()
      await expect(submit).toHaveCSS('background-color', panel)
      await expect(submit).toHaveCSS('border-style', 'dashed')
      await consent.press('Space')
      await expect(box).toHaveCSS('background-color', action)
      await expect(box).toHaveCSS('color', ink)
      await expect(submit).toBeEnabled()
      await expect(submit).toHaveCSS('background-color', action)
      await expect(submit).toHaveCSS('color', ink)
      await expect(submit).toHaveCSS('min-height', '44px')
      await form.getByRole('link').press('Tab')
      await expect(submit).toBeFocused()
      await expect(submit).toHaveCSS('outline-color', dark ? 'rgb(255, 226, 184)' : 'rgb(102, 55, 45)')
      await consent.press('Space')
      await expect(consent).not.toBeChecked()
    }
  })
}
