import { expect, test } from '@playwright/test'

const route = '/examples/undo-redo#roadmap-history-restore'
const guide = '/en/docs/guides/undo-redo#compare-and-restore'
const marker = 'synthetic-private-marker-47'

for (const width of [320, 390, 1366]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`выборочное восстановление, ${width}px, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: scheme })
      const submissions: string[] = []
      page.on('request', (request) => {
        if (request.method() === 'POST') { submissions.push(request.url()) }
      })

      await page.goto(route)
      const section = page.getByRole('region', { name: 'Restore a field from history' })
      const version = section.getByLabel('Version to restore')
      const target = section.getByLabel('Field to restore')
      const compare = section.getByRole('status', { name: 'Comparison with saved record' })
      const rowA = section.getByRole('group', { name: 'Row A', exact: true })
      const rowB = section.getByRole('group', { name: 'Row B', exact: true })
      const name = rowA.getByRole('textbox', { name: 'Name' })
      const note = rowB.getByRole('textbox', { name: 'Note' })
      const privateNote = section.getByLabel('Private note', { exact: true })
      const restore = section.getByRole('button', { name: 'Restore field' })
      const undo = section.getByRole('button', { name: 'Undo', exact: true })
      const redo = section.getByRole('button', { name: 'Redo', exact: true })
      const save = section.getByRole('button', { name: 'Save record' })
      const country = section.getByRole('combobox', { name: 'Country' })
      const city = section.getByRole('combobox', { name: 'City' })
      const snapshot = section.getByRole('region', { name: 'Selected snapshot' }).locator('pre')
      const selectOption = async (control: typeof country, option: string) => {
        await control.click()
        await page.getByRole('option', { name: option, exact: true }).click()
      }

      await expect(section.getByRole('link', { name: 'Read the history restore guide' })).toHaveAttribute(
        'href',
        new RegExp(`${guide}$`),
      )
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
      await expect(page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true })).toBeVisible()
      await expect.poll(() => section.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
      await section.getByText('View history restore source', { exact: true }).click()
      await expect(section.getByText('history.restorePath', { exact: false })).toBeVisible()
      await expect.poll(() => section.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
      await section.getByText('View history restore source', { exact: true }).click()
      await expect(version.locator('option')).toHaveCount(1)
      await expect(compare).toContainText('Matches the saved record')

      await privateNote.fill(marker)
      await name.fill('Edited pickup')
      await note.fill('A different edit')
      await section.getByRole('button', { name: 'Swap rows' }).click()
      await expect(section.getByRole('group', { name: /Row [AB]/ }).first()).toHaveAccessibleName('Row B')
      await expect(compare).toContainText('Changed')
      await version.press('Tab')
      await expect(restore).toBeFocused()
      await expect(restore).toHaveCSS('outline-style', 'solid')
      await page.keyboard.press('Enter')
      await expect(name).toHaveValue('Pickup A')
      await expect(note).toHaveValue('A different edit')
      await expect(privateNote).toHaveValue(marker)
      await expect(compare).toContainText('Matches the saved record')
      await undo.press('Enter')
      await expect(name).toHaveValue('Edited pickup')
      await redo.press('Enter')
      await expect(name).toHaveValue('Pickup A')

      await version.selectOption({ index: await version.locator('option').count() - 1 })
      await section.getByText('View selected snapshot', { exact: true }).click()
      await expect(snapshot).toContainText('Pickup A')
      await expect(snapshot).not.toContainText(marker)
      await expect(snapshot).not.toContainText('privateNote')
      await save.press('Enter')
      await expect(compare).toContainText('Matches the saved record')

      await version.selectOption('0')
      await target.selectOption('country')
      await selectOption(country, 'Germany')
      await selectOption(city, 'Berlin')
      await expect(compare).toContainText('Changed')
      await restore.press('Enter')
      await expect(country).toContainText('Russia')
      await expect(city).toContainText('Berlin')
      await expect(section.getByText('The city must match the country.', { exact: true })).toBeVisible()
      await expect(privateNote).toHaveValue(marker)

      await section.getByLabel('Record', { exact: true }).selectOption('second')
      await expect(name).toHaveValue('Office A')
      await expect(note).toHaveValue('')
      await expect(privateNote).toHaveValue('')
      await expect(version.locator('option')).toHaveCount(1)
      await expect(compare).toContainText('Matches the saved record')
      await expect(restore).toBeDisabled()
      await name.fill('A new edit')
      await restore.press('Enter')
      await expect(name).toHaveValue('Office A')
      await expect(compare).toContainText('Matches the saved record')
      expect(submissions).toEqual([])
    })
  }
}
