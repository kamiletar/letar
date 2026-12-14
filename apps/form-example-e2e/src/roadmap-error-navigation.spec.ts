import { expect, test } from '@playwright/test'

for (const width of [320, 390, 1366]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`error navigation at ${width}px in ${scheme} mode`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto('/examples/server-errors#roadmap-error-navigation')
      const demo = page.getByRole('region', { name: 'Jump from an error to a recipient' })
      await expect(demo.getByRole('heading', { name: 'Jump from an error to a recipient' })).toBeVisible()
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await expect(demo.getByRole('link', { name: 'Error summary API' })).toHaveAttribute(
        'href',
        /\/en\/docs\/api\/form-component(?:#.*)?$/,
      )

      await demo.getByRole('button', { name: 'Check recipients' }).click()
      const summary = demo.getByRole('region', { name: 'Please fix the following errors:' })
      await expect(summary.getByText('Email is required', { exact: true })).toHaveCount(2)
      const actions = summary.getByRole('button', { name: 'Go to field' })
      await demo.getByRole('button', { name: 'Reverse recipients' }).click()
      await expect(demo.getByText('Recipient order: Beta, Alpha')).toBeVisible()
      await actions.first().focus()
      await page.keyboard.press('Tab')
      await expect(actions.nth(1)).toBeFocused()
      await page.keyboard.press('Enter')

      const panel = demo.getByRole('tabpanel', { name: 'Recipients' })
      await expect(panel).toBeVisible()
      const beta = panel.getByRole('textbox', { name: 'Email for Beta' })
      await expect(beta).toBeFocused()
      await expect.poll(() =>
        beta.evaluate((input) => {
          const style = getComputedStyle(input)
          const rect = input.getBoundingClientRect()
          return input.matches(':focus-visible')
            && (style.outlineStyle !== 'none' || style.boxShadow !== 'none')
            && document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === input
        })
      ).toBe(true)
      await expect(demo.getByText('Focused recipient: Beta')).toBeVisible()
      await expect(demo.getByText('Validation attempts: 1')).toBeVisible()

      await demo.getByRole('button', { name: 'Remove Beta field' }).click()
      await expect(beta).toHaveCount(0)
      await actions.nth(1).press('Enter')
      await expect(summary.getByRole('status')).toHaveText('The field is no longer available')
      await expect(actions.nth(1)).toBeFocused()
      await expect(demo.getByText('Validation attempts: 1')).toBeVisible()

      await demo.getByRole('button', { name: 'Restart example' }).click()
      await expect(summary).toHaveCount(0)
      await expect(demo.getByText('Recipient order: Alpha, Beta')).toBeVisible()
      await expect(demo.getByText('Validation attempts: 0')).toBeVisible()
    })
  }
}
