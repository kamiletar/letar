import { expect, test } from '@playwright/test'

const locales = [
  {
    lang: 'ru',
    recipe: 'Сравнение и восстановление поля',
    source: 'Исходник восстановления в песочнице',
    showcase: 'Попробовать восстановление поля на витрине (EN)',
  },
  {
    lang: 'en',
    recipe: 'Compare and restore a field',
    source: 'Field restore sandbox source',
    showcase: 'Try restoring a field in the showcase',
  },
] as const

for (const locale of locales) {
  for (const scheme of ['light', 'dark'] as const) {
    for (const width of [320, 390, 1366]) {
      test(`Restore field · ${locale.lang} · ${scheme} · ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ colorScheme: scheme })
        const recipePath = `/${locale.lang}/docs/guides/undo-redo#compare-and-restore`
        await page.goto(recipePath)
        await expect(page.locator('html')).toHaveAttribute('lang', locale.lang)
        await expect(page.locator('html')).toHaveClass(new RegExp(scheme))
        const main = page.getByRole('main')
        await expect(main.locator('#compare-and-restore')).toContainText(locale.recipe)
        const code = main.locator('pre').filter({ hasText: 'function HistoryRestoreExample' })
        for (const token of ['comparePath', 'restorePath', 'keyField', 'revalidate', 'persistKey', 'sensitivePaths']) {
          await expect(code).toContainText(token)
        }
        const result = main.locator('pre').filter({ hasText: 'Keep this note' })
        await expect(result).toContainText("key: 'a'")
        await expect(result).toContainText("name: 'Original A'")

        const details = main.locator('details').filter({ hasText: locale.source })
        const summary = details.locator('summary')
        await summary.focus()
        await expect(summary).toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(summary).not.toBeFocused()
        await page.keyboard.press('Tab')
        await expect(summary).toBeFocused()
        await page.keyboard.press('Enter')
        await expect(details).toHaveJSProperty('open', true)
        await expect(details.locator('pre')).toContainText('function ComparisonFields')

        const link = main.getByRole('link', { name: locale.showcase })
        const showcaseUrl = 'https://forms-example.letar.best/examples/undo-redo#roadmap-history-restore'
        await expect(link).toHaveAttribute('href', showcaseUrl)
        await expect(link).toHaveAttribute('target', '_blank')
        await expect(link).toHaveAttribute('rel', /noopener/)
        await link.focus()
        await expect(link).toBeFocused()
        await page.context().route(
          'https://forms-example.letar.best/**',
          (route) =>
            route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Local showcase link check</title>' }),
        )
        const [popup] = await Promise.all([page.waitForEvent('popup'), page.keyboard.press('Enter')])
        await expect(popup).toHaveURL(showcaseUrl)
        await popup.close()
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

        await page.goto(`/${locale.lang}/docs/guides/persistence`)
        const related = page.getByRole('main').locator('a[href$="/docs/guides/undo-redo#compare-and-restore"]')
        await expect(related).toHaveText(locale.recipe)
        await expect(related).toHaveAttribute('href', recipePath)
        await related.press('Enter')
        await expect(page).toHaveURL(new RegExp(recipePath + '$'))
      })
    }
  }
}
