import { expect, test } from '@playwright/test'

const locales = [
  {
    lang: 'ru',
    recipe: 'Расписание с перерывами и ночными сменами',
    source: 'Исходник редактора в песочнице',
    showcase: 'Попробовать расписание с интервалами на витрине (EN)',
    conflict: 'Воскресенье 22:00 — понедельник 02:00',
    recovery: 'Перенесите начало понедельника на 02:00',
  },
  {
    lang: 'en',
    recipe: 'Schedules with breaks and overnight shifts',
    source: 'Schedule editor sandbox source',
    showcase: 'Try schedule intervals in the showcase',
    conflict: 'Sunday 22:00 to Monday 02:00',
    recovery: 'Move Monday’s start to 02:00',
  },
] as const

for (const locale of locales) {
  for (const scheme of ['light', 'dark'] as const) {
    for (const width of [320, 390, 1366]) {
      test(`Schedule intervals · ${locale.lang} · ${scheme} · ${width}px`, async ({ page, browserName }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ colorScheme: scheme })
        const recipePath = `/${locale.lang}/docs/fields/specialized#schedule-intervals`

        await page.goto(recipePath)
        const html = page.locator('html')
        await expect(html).toHaveAttribute('lang', locale.lang)
        await expect(html).toHaveClass(new RegExp(scheme))
        const main = page.getByRole('main')
        await expect(main.locator('#schedule-intervals')).toContainText(locale.recipe)

        const example = main.locator('pre').filter({ hasText: 'function ScheduleExample' })
        for (const token of ['ScheduleIntervalsField', 'ScheduleIntervalsWeek', 'extraFields', 'workingHours']) {
          await expect(example).toContainText(token)
        }
        await expect(main.getByText(locale.conflict, { exact: false }).first()).toBeVisible()
        await expect(main.getByText(locale.recovery, { exact: false }).first()).toBeVisible()
        await expect(
          main.locator('pre').filter({ hasText: 'startMinute: 1320' }),
        ).toContainText('endsNextDay: true')

        const details = main.locator('details').filter({ hasText: locale.source })
        await details.locator('summary').press('Enter')
        await expect(details.locator('pre')).toContainText('function ScheduleIntervalsDemoPage')

        const link = main.getByRole('link', { name: locale.showcase })
        await expect(link).toHaveAttribute(
          'href',
          'https://forms-example.letar.best/examples/schedule#roadmap-schedule-intervals',
        )
        await expect(link).toHaveAttribute('target', '_blank')
        await expect(link).toHaveAttribute('rel', /noopener/)
        await link.focus()
        await expect(link).toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(link).not.toBeFocused()
        // В WebKit тестовое окружение пропускает обычные ссылки при обходе Tab.
        if (browserName !== 'webkit') {
          await page.keyboard.press('Tab')
          await expect(link).toBeFocused()
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

        await page.goto(`/${locale.lang}/docs/fields/date`)
        const related = page.getByRole('main').locator('a[href$="/docs/fields/specialized#schedule-intervals"]')
        await expect(related).toHaveText(locale.recipe)
        await expect(related).toHaveAttribute('href', recipePath)
        await related.press('Enter')
        await expect(page).toHaveURL(new RegExp(recipePath + '$'))
      })
    }
  }
}
