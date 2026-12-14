import { expect, test } from '@playwright/test'

for (const width of [320, 390, 1366]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`provider autofill at ${width}px in ${scheme} mode`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto('/examples/autofill#roadmap-confirm-autofill')
      const demo = page.getByRole('region', { name: 'Confirm provider autofill' })
      await expect(demo.getByRole('heading', { name: 'Confirm provider autofill' })).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Contact Form (auto-detected)' })).toBeVisible()
      await expect(page.getByRole('textbox', { name: 'First Name', exact: true })).toHaveAttribute(
        'autocomplete',
        'given-name',
      )
      await expect(demo.getByRole('link', { name: 'Field watchers guide' })).toHaveAttribute(
        'href',
        /\/en\/docs\/guides\/field-watchers#confirm-provider-autofill$/,
      )
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

      const bank = demo.getByRole('region', { name: 'Bank provider' })
      const name = bank.getByRole('textbox', { name: 'Bank name', exact: true })
      const account = bank.getByRole('textbox', { name: 'Correspondent account', exact: true })
      await name.fill('Manual bank name')
      const review = bank.getByRole('button', { name: 'Review suggestions', exact: true })
      await review.press('Enter')
      await expect(bank.getByText('Loading suggestions')).toBeVisible()
      await bank.getByRole('button', { name: 'Bank B', exact: true }).click()
      await review.press('Enter')
      const comparison = bank.getByRole('group', { name: 'Compare suggestions' })
      await expect(comparison.getByText('Manual bank name', { exact: true })).toBeVisible()
      await expect(comparison.getByText('Training Bank B', { exact: true })).toBeVisible()
      await expect(bank.getByText('Returned bank replies: 2')).toBeVisible()
      await expect(comparison.getByText('Training Bank A', { exact: true })).toHaveCount(0)
      const nameProposal = comparison.getByRole('checkbox', { name: 'Bank name: Training Bank B' })
      const accountProposal = comparison.getByRole('checkbox', { name: 'Correspondent account: DEMO-CORR-B' })
      await expect(nameProposal).not.toBeChecked()
      await expect(accountProposal).toBeChecked()
      await expect(bank.getByText('Selected: 1')).toBeVisible()
      await nameProposal.focus()
      await page.keyboard.press('Tab')
      await expect(accountProposal).toBeFocused()
      await expect.poll(() =>
        accountProposal.evaluate((input) => {
          const style = getComputedStyle(input)
          const rect = input.getBoundingClientRect()
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
          return {
            focusVisible: input.matches(':focus-visible'),
            visibleRing: style.outlineStyle !== 'none' || style.boxShadow !== 'none',
            unobscured: hit === input,
            coveringElement: hit?.getAttribute('aria-label') ?? hit?.tagName ?? null,
          }
        })
      ).toMatchObject({
        focusVisible: true,
        visibleRing: true,
        unobscured: true,
        coveringElement: 'Correspondent account: DEMO-CORR-B',
      })
      await page.keyboard.press('Space')
      await expect(bank.getByText('Selected: 0')).toBeVisible()
      await page.keyboard.press('Space')
      await expect(bank.getByText('Selected: 1')).toBeVisible()
      await bank.getByRole('button', { name: 'Apply selected' }).press('Enter')
      await expect(account).toHaveValue('DEMO-CORR-B')
      await expect(name).toHaveValue('Manual bank name')
      await expect(bank.getByText('Group checks: 1')).toBeVisible()
      await expect(bank.getByText('Bank group validated')).toBeVisible()
      await bank.getByRole('button', { name: 'Undo autofill' }).press('Enter')
      await expect(account).toHaveValue('')
      await expect(name).toHaveValue('Manual bank name')

      const address = demo.getByRole('region', { name: 'Address provider' })
      await address.getByRole('textbox', { name: 'Street address', exact: true }).fill('Training')
      const addressReview = address.getByRole('button', { name: 'Review suggestions' })
      await expect(addressReview).toHaveCount(0)
      await address.getByText('Training Street, 9', { exact: true }).click()
      await addressReview.click()
      await expect(address.getByText('Selected: 2')).toBeVisible()
      await address.getByRole('button', { name: 'Apply selected' }).click()
      await expect(address.getByRole('textbox', { name: 'City', exact: true })).toHaveValue('Training City')
      await expect(address.getByRole('textbox', { name: 'Postal code', exact: true })).toHaveValue('000000')
      await expect(address.getByText('Address group validated')).toBeVisible()
      await addressReview.click()
      await expect(address.getByText('No new suggestions')).toBeVisible()

      await demo.getByRole('button', { name: 'Restart example' }).click()
      await expect(name).toHaveValue('')
      await expect(address.getByRole('textbox', { name: 'City', exact: true })).toHaveValue('')
      await expect(bank.getByText('Returned bank replies: 0')).toBeVisible()
      await demo.getByText('Source pattern', { exact: true }).click()
      await expect(demo.getByText(/<ProviderAutofillReview/)).toBeVisible()
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })
  }
}
