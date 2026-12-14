import { expect, test } from '@playwright/test'

const route = '/examples/schedule#roadmap-schedule-intervals'
const documentation = '/en/docs/fields/specialized#schedule-intervals'
const interval = (startMinute: number, endMinute: number, endsNextDay = false) => ({
  startMinute,
  endMinute,
  endsNextDay,
})

for (const width of [320, 390, 1366]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`интервалы расписания, ${width}px, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ colorScheme: scheme })
      const submissions: string[] = []
      page.on('request', (request) => {
        if (request.method() === 'POST') { submissions.push(request.url()) }
      })

      await page.goto(route)
      const section = page.getByRole('region', { name: 'Schedule with breaks and overnight shifts' })
      const time = (day: string, index: number, boundary: 'start' | 'end') =>
        section.getByLabel(`Hours, ${day}, interval ${index}, ${boundary}`, { exact: true })
      const mode = (day: string) => section.getByLabel(`Hours, ${day}, day mode`, { exact: true })
      const mondayStart = time('Monday', 1, 'start')
      const sundayEnd = time('Sunday', 1, 'end')
      const overnight = section.getByRole('checkbox', { name: 'Hours, Sunday, interval 1, ends next day' })
      const copy = section.getByRole('button', { name: 'Copy Monday to visible weekdays' })
      const save = section.getByRole('button', { name: 'Save schedule' })
      const startOver = section.getByRole('button', { name: 'Start over' })
      const result = section.getByRole('region', { name: 'Saved schedule' })
      const savedHours = async () => JSON.parse(await result.locator('pre').innerText()) as { hours: unknown }
      const overlap = 'Monday, interval 1 overlaps Sunday, interval 1.'

      await expect(section.getByRole('link', { name: 'Read the schedule intervals guide' })).toHaveAttribute(
        'href',
        new RegExp(`${documentation}$`),
      )
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
      await expect(page.getByRole('heading', { name: '1. Instructor Schedule' })).toBeVisible()
      await expect(page.getByRole('heading', { name: '2. Monday and Tuesday' })).toBeVisible()
      await expect.poll(() => section.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
      await section.getByText('View schedule intervals source', { exact: true }).click()
      await expect(section.getByText('extraFields: { ScheduleIntervals: ScheduleIntervalsField }', { exact: false }))
        .toBeVisible()
      await expect.poll(() => section.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)

      await expect(mondayStart).toHaveValue('01:00')
      await expect(time('Sunday', 1, 'start')).toHaveValue('22:00')
      await expect(sundayEnd).toHaveValue('23:00')
      await expect(mode('Tuesday')).toHaveValue('off')
      await expect(mode('Saturday')).toHaveValue('off')
      await expect(mode('Wednesday')).toHaveCount(0)

      await startOver.press('Shift+Tab')
      await expect(save).toBeFocused()
      await expect(save).toHaveCSS('outline-style', 'solid')
      await page.keyboard.press('Enter')
      await expect(result).toBeVisible()
      expect((await savedHours()).hours).toMatchObject({
        monday: { open: '01:00', close: '03:00' },
        wednesday: { open: '13:00', close: '14:00' },
        sunday: { open: '22:00', close: '23:00' },
      })

      await overnight.check()
      await sundayEnd.fill('02:00')
      await expect(mondayStart).toHaveAccessibleDescription(overlap)
      await expect(sundayEnd).toHaveAccessibleDescription(overlap)
      await expect(sundayEnd).toHaveAttribute('aria-invalid', 'true')
      await save.click()
      await expect(result).toHaveCount(0)
      await expect(mondayStart).toHaveValue('01:00')
      await expect(sundayEnd).toHaveValue('02:00')

      await mondayStart.fill('02:00')
      await expect(mondayStart).not.toHaveAttribute('aria-invalid', 'true')
      await expect(sundayEnd).not.toHaveAttribute('aria-invalid', 'true')
      await expect(section.getByText(overlap, { exact: true })).toHaveCount(0)
      await copy.press('Enter')
      await expect(time('Tuesday', 1, 'start')).toHaveValue('02:00')
      await expect(time('Tuesday', 1, 'end')).toHaveValue('03:00')

      await time('Tuesday', 1, 'end').fill('12:00')
      await time('Tuesday', 1, 'start').fill('09:00')
      await section.getByRole('button', { name: 'Hours, Tuesday, add interval' }).press('Enter')
      await time('Tuesday', 2, 'end').fill('18:00')
      await time('Tuesday', 2, 'start').fill('13:00')
      await mode('Saturday').selectOption('all-day')

      await save.press('Enter')
      await expect(result).toBeVisible()
      expect((await savedHours()).hours).toEqual({
        monday: { kind: 'intervals', intervals: [interval(120, 180)] },
        tuesday: { kind: 'intervals', intervals: [interval(540, 720), interval(780, 1080)] },
        wednesday: { kind: 'intervals', intervals: [interval(780, 840)] },
        thursday: { kind: 'off' },
        friday: { kind: 'off' },
        saturday: { kind: 'all-day' },
        sunday: { kind: 'intervals', intervals: [interval(1320, 120, true)] },
      })
      await expect.poll(() => section.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)

      await startOver.press('Enter')
      await expect(startOver).toBeFocused()
      await expect(result).toHaveCount(0)
      await expect(mondayStart).toHaveValue('01:00')
      await expect(sundayEnd).toHaveValue('23:00')
      await expect(overnight).not.toBeChecked()
      await expect(mode('Tuesday')).toHaveValue('off')
      await save.press('Enter')
      await expect(result).toBeVisible()
      expect((await savedHours()).hours).toMatchObject({ monday: { open: '01:00', close: '03:00' } })
      expect(submissions).toEqual([])
    })
  }
}
