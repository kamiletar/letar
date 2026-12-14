import { expect, test } from '@playwright/test'

const route = '/examples/documents#roadmap-plate-number'
const documentation = '/en/docs/guides/masks#plate-number'

for (const width of [320, 390, 1366]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`госномер, ${width}px, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: scheme })
      const submittedRequests: string[] = []
      page.on('request', (request) => {
        if (request.method() === 'POST') {
          submittedRequests.push(request.url())
        }
      })

      await page.goto(route)
      const section = page.getByRole('region', { name: 'Vehicle registration plate' })
      const input = section.getByRole('textbox', { name: 'Plate number' })
      const check = section.getByRole('button', { name: 'Check plate' })
      const restart = section.getByRole('button', { name: 'Start over' })
      const canonical = section.getByRole('status', { name: 'Canonical plate' })

      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await expect(section.getByRole('link', { name: 'Read the plate number guide' })).toHaveAttribute(
        'href',
        new RegExp(`${documentation}$`),
      )
      await expect(page.getByRole('button', { name: 'Register Company' })).toBeVisible()
      const source = section.getByText('View plate number source', { exact: true })
      await source.click()
      await expect(section.locator('pre')).toContainText('zRu.plateNumber()')
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await source.click()

      await input.press('Tab')
      await expect(check).toBeFocused()
      await expect(check).toHaveCSS('outline-style', 'solid')
      await input.pressSequentially('a123bc77', { delay: 20 })
      await expect(input).toHaveValue('А 123 ВС 77')
      await check.press('Enter')
      await expect(canonical).toHaveText('А123ВС77')

      await input.press('ControlOrMeta+A')
      await page.keyboard.insertText('A 123 ВC 77')
      await expect(input).toHaveValue('А 123 ВС 77')
      await input.press('End')
      await input.press('Shift+ArrowLeft')
      await input.press('Shift+ArrowLeft')
      await page.keyboard.insertText('799')
      await expect(input).toHaveValue('А 123 ВС 799')
      await expect.poll(() => input.evaluate((element: HTMLInputElement) => element.selectionStart)).toBe(12)
      await check.press('Enter')
      await expect(canonical).toHaveText('А123ВС799')

      await input.press('End')
      await input.press('ArrowLeft')
      await input.press('Shift+ArrowLeft')
      await page.keyboard.insertText('4')
      await expect(input).toHaveValue('А 123 ВС 749')
      await expect.poll(() => input.evaluate((element: HTMLInputElement) => element.selectionStart)).toBe(11)

      await input.press('ControlOrMeta+A')
      await page.keyboard.insertText('A 123 BZ 7!')
      await expect(input).toHaveValue('А 123 ВZ 7!')
      await expect(input).toHaveAttribute('aria-invalid', 'true')
      await check.press('Enter')
      await expect(canonical).toHaveText('')
      await input.clear()
      await expect(input).toHaveValue('')

      await input.fill('А123ВС77')
      await check.press('Enter')
      await expect(canonical).toHaveText('А123ВС77')
      await restart.press('Enter')
      await expect(input).toHaveValue('')
      await expect(canonical).toHaveText('')
      await expect(restart).toBeFocused()
      await input.fill('А123ВС799')
      await check.press('Enter')
      await expect(canonical).toHaveText('А123ВС799')
      expect(submittedRequests).toEqual([])
    })
  }
}
