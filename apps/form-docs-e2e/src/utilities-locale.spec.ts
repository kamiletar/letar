import { expect, test } from '@playwright/test'
const scenarios = [
  ['analytics', 'Аналитика формы', 'Form Analytics'],
  ['debug-values', 'Значения формы', 'Debug Values'],
  ['offline', 'Название отчёта', 'Report Title'],
  ['readonly', 'Просмотр данных', 'ReadOnly View'],
  ['skeleton', 'Загрузка формы', 'Form Skeleton'],
  ['testing-utilities', 'Тестирование форм', 'Testing Utilities'],
  ['undo-redo', 'Отмена и повтор', 'Undo / Redo'],
  ['utility', 'Вспомогательные компоненты', 'Utility Components'],
]
for (const [demo, ru, en] of scenarios) {
  test(demo + ' · RU, EN и исходная ссылка', async ({ page }) => {
    await page.route(
      '**/*',
      (route) => new URL(route.request().url()).hostname === 'localhost' ? route.continue() : route.abort(),
    )
    for (const lang of ['ru', 'en', '']) {
      await page.goto('/demo/' + demo + (lang ? '?lang=' + lang : ''), { waitUntil: 'domcontentloaded' })
      await page.waitForLoadState('load')
      const scope = page.locator('div[data-demo-ready][lang="' + (lang || 'en') + '"]:visible').first()
      await expect(scope).toContainText(lang === 'ru' ? ru : en, { timeout: 15000 })
      if (!lang) { continue }
      const input = scope.locator('input:visible').first()
      if (!['readonly', 'skeleton', 'testing-utilities'].includes(demo)) {
        await expect(input).toBeVisible({ timeout: 15000 })
        await input.fill('')
        await input.pressSequentially('Test')
        await input.press('Tab')
        await expect(input).toHaveValue('Test')
        if (demo === 'undo-redo') {
          await input.press('Control+z')
          await expect(input).toHaveValue('')
        }
        if (['utility', 'analytics'].includes(demo)) {
          await scope.locator('button[type=submit]').first().click()
          await expect(scope.locator('[aria-invalid=true]').first()).toBeVisible()
        }
      } else {
        await expect(scope.locator('details').first()).not.toHaveAttribute('open', '')
        await scope.locator('summary').first().press('Enter')
        await expect(scope.locator('details').first()).toHaveAttribute('open', '')
      }
    }
  })
}
