import { expect, test } from '@playwright/test'

const locales = [
  {
    lang: 'en',
    heading: 'Dependency inspector',
    showcase: 'Try the dependency inspector in the showcase',
    source: 'Inspector source in the sandbox',
    related: 'Inspect declared dependencies',
  },
  {
    lang: 'ru',
    heading: 'Инспектор зависимостей',
    showcase: 'Попробовать инспектор зависимостей на витрине (EN)',
    source: 'Исходник инспектора в песочнице',
    related: 'Посмотреть объявленные зависимости',
  },
]

for (const locale of locales) {
  for (const width of [320, 390, 1366]) {
    for (const theme of ['light', 'dark'] as const) {
      test(`инспектор: ${locale.lang}, ${width}px, ${theme}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.emulateMedia({ colorScheme: theme })
        const guide = `/${locale.lang}/docs/guides/depends-on#dependency-inspector`
        await page.goto(guide, { waitUntil: 'domcontentloaded' })
        const main = page.getByRole('main')
        const heading = main.locator('h2#dependency-inspector')
        await expect(heading).toContainText(locale.heading)
        await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`))
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

        await expect(main.locator('pre').filter({ hasText: 'DependencyInspector' }).first()).toContainText('relativeTo')
        await expect(main.getByText('A → B → A', { exact: true })).toBeVisible()
        const showcase = main.getByRole('link', { name: locale.showcase })
        await expect(showcase).toHaveAttribute(
          'href',
          'https://forms-example.letar.best/examples/depends-on#roadmap-dependency-inspector',
        )
        await showcase.focus()
        await showcase.press('Tab')
        const source = main.getByText(locale.source, { exact: true })
        await expect(source).toBeFocused()
        await source.press('Enter')
        await expect(main.locator('pre').filter({ hasText: 'function DependencyDiagram' })).toBeVisible()
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

        await page.goto(`/${locale.lang}/docs/guides/debug-values`, { waitUntil: 'domcontentloaded' })
        await expect(page.getByRole('link', { name: locale.related })).toHaveAttribute('href', guide)
      })
    }
  }
}
