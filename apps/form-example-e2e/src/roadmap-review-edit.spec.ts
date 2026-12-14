import { expect, test } from '@playwright/test'

const route = '/examples/readonly#roadmap-review-edit'
const documentation = '/en/docs/guides/readonly-view#review-before-submission'

for (const width of [320, 390, 1366]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`проверка получателей, ${width}px, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: scheme })
      const submittedRequests: string[] = []
      page.on('request', (request) => {
        if (request.method() === 'POST' && request.postData()?.includes('Maria Updated')) {
          submittedRequests.push(request.url())
        }
      })

      await page.goto(route)
      const section = page.getByRole('region', { name: 'Review before submission' })
      const review = section.getByRole('button', { name: 'Review recipients' })
      const editFirst = section.getByRole('button', { name: 'Edit recipient 1' })
      const editSecond = section.getByRole('button', { name: 'Edit recipient 2' })
      const back = section.getByRole('button', { name: 'Back to review' })
      const firstCard = section.getByRole('article', { name: 'Recipient 1' })
      const secondCard = section.getByRole('article', { name: 'Recipient 2' })
      const firstName = section.getByRole('textbox', { name: 'Recipient 1 name' })
      const secondName = section.getByRole('textbox', { name: 'Recipient 2 name' })
      const status = section.getByRole('status')

      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await expect(section.getByRole('link', { name: 'Read the review guide' })).toHaveAttribute(
        'href',
        new RegExp(`${documentation}$`),
      )
      const source = section.getByText('View review source', { exact: true })
      await source.click()
      await expect(section.locator('pre')).toContainText('FormReadOnlyView')
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await source.click()

      await review.press('Enter')
      await expect(section.getByRole('heading', { name: 'Review your request' })).toBeFocused()
      await expect(firstCard.getByText('Maria', { exact: true })).toBeVisible()
      await expect(secondCard.getByText('Boris', { exact: true })).toBeVisible()
      await expect(firstCard.getByText('0', { exact: true })).toBeVisible()
      await expect(firstCard.getByText('Pickup', { exact: true })).toBeVisible()
      await expect(secondCard.getByText('Delivery', { exact: true })).toBeVisible()
      await expect(firstCard.getByText('After 12:00', { exact: true })).toBeVisible()
      await expect(section).not.toContainText('internal-only-demo')
      await expect(status).toHaveText('Submissions: 0')

      await editFirst.press('Enter')
      await expect(firstName).toBeFocused()
      await firstName.fill('Maria Updated')
      await back.press('Enter')
      await expect(editFirst).toBeFocused()
      await expect(editFirst).toHaveCSS('outline-style', 'solid')
      await expect(firstCard.getByText('Maria Updated', { exact: true })).toBeVisible()
      await expect(secondCard.getByText('Boris', { exact: true })).toBeVisible()

      await editSecond.press('Enter')
      await expect(secondName).toBeFocused()
      await secondName.fill('Boris Updated')
      const includeComments = section.getByRole('checkbox', { name: 'Include public comments in the review' })
      await includeComments.press('Space')
      await expect(includeComments).not.toBeChecked()
      await back.press('Enter')
      await expect(editSecond).toBeFocused()
      await expect(firstCard.getByText('Maria Updated', { exact: true })).toBeVisible()
      await expect(secondCard.getByText('Boris Updated', { exact: true })).toBeVisible()
      await expect(firstCard.getByText('0', { exact: true })).toBeVisible()
      await expect(firstCard.getByText('Pickup', { exact: true })).toBeVisible()
      await expect(secondCard.getByText('Delivery', { exact: true })).toBeVisible()
      await expect(firstCard.getByText('After 12:00', { exact: true })).toHaveCount(0)
      const total = section.getByRole('region', { name: 'Request totals' })
      await expect(total.getByText('2', { exact: true })).toBeVisible()
      await expect(section).not.toContainText('internal-only-demo')

      const submit = section.getByRole('button', { name: 'Confirm and submit' })
      await submit.evaluate((control) => {
        const button = control as HTMLButtonElement
        button.click()
        button.click()
      })
      await expect(status).toHaveText('Submissions: 1')
      await expect(submit).toBeDisabled()
      expect(submittedRequests).toEqual([])
      await section.getByRole('button', { name: 'Restart review' }).press('Enter')
      await expect(firstName).toBeFocused()
      await expect(firstName).toHaveValue('Maria')
      await expect(secondName).toHaveValue('Boris')
      await expect(includeComments).toBeChecked()
      await expect(status).toHaveText('Submissions: 0')
    })
  }
}
