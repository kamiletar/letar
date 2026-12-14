import { expect, test } from '@playwright/test'

const route = '/examples/persistence#roadmap-draft-status'
const documentation = '/en/docs/guides/persistence#local-draft-status-and-retry'

for (const width of [320, 390, 1366]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`авточерновик, ${width}px, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: scheme })
      const submitted: string[] = []
      page.on('request', (request) => {
        if (request.method() === 'POST' && request.postData()?.includes('Latest automatic draft')) {
          submitted.push(request.url())
        }
      })

      await page.goto(route)
      const section = page.getByRole('region', { name: 'Automatic draft status' })
      const draft = section.getByRole('textbox', { name: 'Automatic draft text' })
      const notice = section.getByRole('status')
      const retry = section.getByRole('button', { name: 'Retry', exact: true })
      const fail = section.getByRole('button', { name: 'Fail next write' })
      const clear = section.getByRole('button', { name: 'Clear automatic draft' })

      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await expect(section.getByRole('link', { name: 'Read the draft status guide' })).toHaveAttribute(
        'href',
        new RegExp(`${documentation}$`),
      )
      await expect(page.getByRole('button', { name: 'Save Draft', exact: true })).toBeVisible()
      const source = section.getByText('View automatic draft source', { exact: true })
      await source.click()
      await expect(section.locator('pre')).toContainText('useFormPersistence')
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await source.click()

      await draft.fill('First automatic draft')
      await expect(notice).toHaveText('Waiting to save the draft on this device…')
      await expect(notice).toHaveText(/Draft saved on this device at \d{2}:\d{2}/)
      await fail.click()
      await expect(notice).toHaveText('The next automatic draft write will fail.')
      await draft.fill('Latest automatic draft')
      await expect(notice).toHaveText('Your latest changes were not saved.')
      await draft.press('Tab')
      await expect(retry).toBeFocused()
      await expect(retry).toHaveCSS('outline-style', 'solid')
      await retry.press('Enter')
      await expect(notice).toHaveText(/Draft saved on this device at \d{2}:\d{2}/)
      await expect(retry).toBeFocused()
      expect(submitted).toEqual([])

      await page.reload()
      const dialog = page.getByRole('dialog', { name: 'Restore automatic draft?' })
      await dialog.getByRole('button', { name: 'Restore', exact: true }).click()
      await expect(draft).toHaveValue('Latest automatic draft')
      await clear.click()
      await expect(notice).toHaveText('Automatic draft cleared.')
      await expect(draft).toHaveValue('')
      await expect(retry).toBeDisabled()

      await draft.fill('Another round')
      await expect(notice).toHaveText(/Draft saved on this device at \d{2}:\d{2}/)
      await fail.click()
      await draft.fill('Discard this automatic draft')
      await expect(notice).toHaveText('Your latest changes were not saved.')
      await clear.click()
      await expect(notice).toHaveText('Automatic draft cleared.')
      await expect(retry).toBeDisabled()
      await retry.evaluate((control) => (control as HTMLButtonElement).click())
      await page.reload()
      await expect(dialog).toHaveCount(0)
      await expect(draft).toHaveValue('')
    })
  }
}
