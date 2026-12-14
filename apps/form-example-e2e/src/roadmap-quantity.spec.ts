import { expect, test } from '@playwright/test'

const route = '/examples/calculated#roadmap-quantity'
const documentation = '/en/docs/fields/number#quantity'

for (const width of [320, 390, 1366]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`величины, ${width}px, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: scheme })
      const posts: string[] = []
      page.on('request', (request) => {
        if (request.method() === 'POST') {
          posts.push(request.url())
        }
      })

      await page.goto(route)
      const section = page.getByRole('region', { name: 'Quantities and unit switching' })
      await expect(section).toBeVisible()
      const mass = section.getByRole('spinbutton', { name: 'Mass', exact: true })
      const massUnit = section.getByRole('combobox', { name: 'Mass unit' })
      const massOptions = page.getByRole('listbox', { name: 'Mass unit' })
      const base = section.getByRole('status', { name: 'Stored mass' })
      const volume = section.getByTestId('calculated-value')
      const check = section.getByRole('button', { name: 'Check quantities' })
      const restart = section.getByRole('button', { name: 'Start over' })
      const submission = section.getByRole('status', { name: 'Checked quantities' })

      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
      await expect(page.getByRole('button', { name: 'Place Order' })).toBeVisible()
      await expect(section.getByRole('link', { name: 'Read the unit switching guide' })).toHaveAttribute(
        'href',
        new RegExp(`${documentation}$`),
      )
      await expect(volume).toHaveText('6 L')
      await expect(base).toHaveText('—')

      const source = section.getByText('View quantities source', { exact: true })
      await source.press('Enter')
      await expect(section.locator('pre')).toContainText('Form.Field.Calculated')
      await expect(section.locator('pre')).toContainText('1_000_000')
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await source.press('Enter')

      await mass.press('Tab')
      await expect(massUnit).toBeFocused()
      await expect(massUnit).toHaveCSS('outline-style', 'solid')
      await mass.fill('1.25')
      await mass.blur()
      await expect(base).toHaveText('1250 g')

      await massUnit.click()
      await massOptions.getByRole('option', { name: 'g', exact: true }).click()
      await expect(mass).toHaveValue('1250')
      await expect(base).toHaveText('1250 g')
      await massUnit.click()
      await massOptions.getByRole('option', { name: 'kg', exact: true }).click()
      await expect(mass).toHaveValue('1.25')
      await expect(base).toHaveText('1250 g')

      for (const dimension of ['Length', 'Height']) {
        const unitLabel = dimension + ' unit'
        await section.getByRole('combobox', { name: unitLabel }).click()
        await page.getByRole('listbox', { name: unitLabel }).getByRole('option', { name: 'cm', exact: true }).click()
      }
      await expect(section.getByRole('spinbutton', { name: 'Length' })).toHaveValue('10')
      await expect(section.getByRole('spinbutton', { name: 'Width' })).toHaveValue('20')
      await expect(section.getByRole('spinbutton', { name: 'Height' })).toHaveValue('30')
      await expect(volume).toHaveText('6 L')
      await check.press('Enter')
      for (const value of ['1250 g', '100 mm', '200 mm', '300 mm', '6 L']) {
        await expect(submission).toContainText(value)
      }

      await mass.fill('0.0001')
      await expect(section.getByText('Mass must be a whole number of grams.')).toBeVisible()
      await expect(base).toHaveText('—')
      await mass.fill('0')
      await expect(base).toHaveText('0 g')
      await check.press('Enter')
      await expect(submission).toContainText('0 g')
      await mass.clear()
      await expect(base).toHaveText('—')
      const height = section.getByRole('spinbutton', { name: 'Height' })
      await height.clear()
      await expect(volume).toHaveText('—')
      await check.press('Enter')
      await expect(submission).toContainText('Mass: —')
      await expect(submission).toContainText('Volume: —')

      await restart.press('Enter')
      await expect(restart).toBeFocused()
      await expect(mass).toHaveValue('')
      await expect(submission).toBeEmpty()
      await expect(volume).toHaveText('6 L')
      await mass.fill('1.25')
      await check.press('Enter')
      await expect(submission).toContainText('1250 g')
      expect(posts).toEqual([])
    })
  }
}
