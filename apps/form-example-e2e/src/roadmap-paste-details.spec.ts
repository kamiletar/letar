import { expect, test } from '@playwright/test'

const route = '/examples/documents#roadmap-paste-details'
const sample = [
  'Получатель: Учебный получатель',
  'КПП: 000001000',
  'БИК: 040000000',
  'БИК: 040000001',
  'р/с: 00000000000000000000',
  'к/с: 30100000000000000006',
].join('\n')

for (const width of [320, 390, 1366]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`вставка реквизитов, ${width}px, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: scheme })
      const requests: string[] = []
      const logs: string[] = []
      page.on('request', (request) => {
        if (request.method() === 'POST' || request.url().includes('/api/banks')) { requests.push(request.url()) }
      })
      page.on('console', (message) => {
        if (message.text().includes('Учебный получатель')) { logs.push(message.text()) }
      })

      await page.goto(route)
      const area = page.getByRole('region', { name: 'Paste bank details' })
      const paste = area.getByRole('button', { name: 'Paste bank details' })
      const input = area.getByRole('textbox', { name: 'Pasted bank details' })
      const name = area.getByRole('textbox', { name: 'Recipient’s full name' })
      const account = area.getByRole('textbox', { name: 'Recipient account' })
      const corrAccount = area.getByRole('textbox', { name: 'Correspondent account' })
      const apply = area.getByRole('button', { name: 'Apply selected' })

      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await expect(area.getByRole('link', { name: 'Read the bank details guide' })).toHaveAttribute(
        'href',
        /\/en\/docs\/guides\/russian-documents#bank-details-paste$/,
      )
      await expect(area.getByRole('link', { name: 'View the paste source' })).toHaveAttribute(
        'href',
        /\/libs\/forms\/demo\/bank-details-paste\.tsx$/,
      )
      await expect(page.getByRole('region', { name: 'Vehicle registration plate' })).toBeVisible()

      await name.fill('Manual recipient')
      await paste.press('Enter')
      await input.fill(sample)
      await input.press('Tab')
      const parse = area.getByRole('button', { name: 'Parse details' })
      await expect(parse).toBeFocused()
      await expect(parse).toHaveCSS('outline-style', 'solid')
      await parse.press('Enter')
      await expect(input).toHaveCount(0)
      await expect(account).toHaveValue('')
      await expect(apply).toBeEnabled()
      await area.getByRole('button', { name: 'Cancel paste' }).press('Enter')
      await expect(area.getByRole('textbox', { name: 'Bank BIK' })).toHaveValue('')

      await paste.press('Enter')
      await expect(input).toHaveValue('')
      await input.fill(sample)
      await parse.press('Enter')
      await area.getByRole('radio', { name: '040000001' }).check()
      await expect(area.getByText('Recipient account. Unable to validate against the BIK.')).toBeVisible()
      await area.getByRole('radio', { name: '040000000' }).check()
      await apply.press('Enter')
      await expect(area.getByText('Selected bank details applied.')).toBeVisible()
      await expect(name).toHaveValue('Manual recipient')
      await expect(account).toHaveValue('00000000000000000000')
      await expect(corrAccount).toHaveValue('30100000000000000006')
      await expect(area.getByRole('textbox', { name: 'Recipient KPP' })).toHaveValue('000001000')
      await area.getByRole('button', { name: 'Start over' }).press('Enter')
      await expect(account).toHaveValue('')
      await expect(corrAccount).toHaveValue('')
      await paste.press('Enter')
      await expect(input).toHaveValue('')

      const storage = await page.evaluate(() =>
        JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } })
      )
      expect(storage).not.toContain('Учебный получатель')
      expect(requests).toEqual([])
      expect(logs).toEqual([])
    })
  }
}
