import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

function getNextStepButton(page: Page) {
  return page.locator('form').getByRole('button', { name: /^(Next|Далее)$/i })
}

test.describe('Multi-Step Form', () => {
  test('загружает страницу multi-step', async ({ page }) => {
    await page.goto('/examples/multi-step')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('отображает индикатор шагов', async ({ page }) => {
    await page.goto('/examples/multi-step')
    // Должен быть видим индикатор шагов (Steps)
    await expect(page.locator('[data-scope="steps"]').first()).toBeVisible()
  })

  test('навигация между шагами', async ({ page }) => {
    await page.goto('/examples/multi-step')
    const nextButton = getNextStepButton(page)
    await expect(nextButton).toBeVisible()
    await expect(nextButton).toHaveAttribute('data-assist-id', 'multi-step.next')
  })

  test('находит кнопку формы на обоих языках при наличии Dev Tools', async ({ page }) => {
    for (const label of ['Next', 'Далее']) {
      await page.setContent(`
        <form><button type="button" data-assist-id="multi-step.next">${label}</button></form>
        <button type="button">${label}</button>
        <button type="button" aria-label="Open Next.js Dev Tools">N</button>
      `)
      const nextButton = getNextStepButton(page)
      await expect(nextButton).toHaveCount(1)
      await expect(nextButton).toHaveAttribute('data-assist-id', 'multi-step.next')
    }
  })
})
