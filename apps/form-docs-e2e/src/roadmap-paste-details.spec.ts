import { expect, test } from '@playwright/test'

const locales = [
  {
    lang: 'ru',
    recipe: 'Разбор реквизитов из вставленного текста',
    source: 'Исходник сравнения в песочнице',
    showcase: 'Попробовать вставку реквизитов на витрине (EN)',
    action: 'Применить выбранное',
  },
  {
    lang: 'en',
    recipe: 'Parsing pasted bank details',
    source: 'Bank details review sandbox source',
    showcase: 'Try pasting bank details in the showcase',
    action: 'Apply selected',
  },
] as const

for (const locale of locales) {
  for (const scheme of ['light', 'dark'] as const) {
    for (const width of [320, 390, 1366]) {
      test(`Bank details paste · ${locale.lang} · ${scheme} · ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ colorScheme: scheme })
        const recipePath = `/${locale.lang}/docs/guides/russian-documents#bank-details-paste`
        await page.goto(recipePath)
        await expect(page.locator('html')).toHaveAttribute('lang', locale.lang)
        await expect(page.locator('html')).toHaveClass(new RegExp(scheme))
        const main = page.getByRole('main')
        await expect(main.locator('#bank-details-paste')).toContainText(locale.recipe)
        await expect(main.locator('#formdocumentbankdetails')).toBeVisible()

        const example = main.locator('pre').filter({ hasText: 'function BankDetailsPasteExample' })
        for (const text of ['Form.Document.BankDetails', 'details.kpp', 'validateBankAccountWithBik', locale.action]) {
          await expect(example).toContainText(text)
        }
        const fixture = main.locator('pre').filter({ hasText: 'БИК: 040000000' })
        await expect(fixture).toContainText('БИК: 040000001')
        await expect(fixture).toContainText('00000000000000000000')
        await expect(fixture).toContainText('30100000000000000006')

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
        await expect(details.locator('pre')).toContainText('function BankDetailsPaste')

        const link = main.getByRole('link', { name: locale.showcase })
        const showcaseUrl = 'https://forms-example.letar.best/examples/documents#roadmap-paste-details'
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

        await page.goto(`/${locale.lang}/docs/guides/validation`)
        const related = page.getByRole('main').locator('a[href$="/docs/guides/russian-documents#bank-details-paste"]')
        await expect(related).toHaveText(locale.recipe)
        await expect(related).toHaveAttribute('href', recipePath)
        await related.press('Enter')
        await expect(page).toHaveURL(new RegExp(recipePath + '$'))
      })
    }
  }
}
