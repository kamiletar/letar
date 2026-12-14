import { expect, test } from '@playwright/test'

const locales = [
  {
    lang: 'ru',
    scheme: 'dark',
    recipe: 'Величины и переключение единиц',
    source: 'Исходник массы и габаритов',
    showcase: 'Попробовать смену единиц на витрине (EN)',
    liters: '6 л',
  },
  {
    lang: 'en',
    scheme: 'light',
    recipe: 'Quantities and unit switching',
    source: 'Mass and dimensions source',
    showcase: 'Try switching units in the showcase',
    liters: '6 L',
  },
] as const

for (const { lang, scheme, recipe, source, showcase, liters } of locales) {
  test('Quantities and unit switching · ' + lang, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: scheme })
    const recipePath = '/' + lang + '/docs/fields/number#quantity'

    await page.goto(recipePath)
    const html = page.locator('html')
    await expect(html).toHaveAttribute('lang', lang)
    await expect(html).toHaveClass(new RegExp(scheme))
    const main = page.getByRole('main')
    await expect(main.locator('#quantity')).toContainText(recipe)

    const example = main.locator('pre').filter({ hasText: 'function MassQuantity' })
    for (const token of ['Form.Field.Number', 'Form.Field.Select', 'Form.Watch', 'programmaticInput']) {
      await expect(example).toContainText(token)
    }
    for (const sample of ['1250', liters]) {
      await expect(main.getByText(sample, { exact: true }).first()).toBeVisible()
    }

    const details = main.locator('details').filter({ hasText: source })
    await details.locator('summary').press('Enter')
    await expect(details.locator('pre').filter({ hasText: 'function QuantitiesDemo' })).toContainText('1_000_000')

    const link = main.getByRole('link', { name: showcase })
    await expect(link).toHaveAttribute('href', 'https://forms-example.letar.best/examples/calculated#roadmap-quantity')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
    await link.focus()
    await expect(link).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(link).not.toBeFocused()
    // WebKit в тестовом окружении исключает обычные ссылки при обходе Tab.
    if (browserName !== 'webkit') {
      await page.keyboard.press('Tab')
      await expect(link).toBeFocused()
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)

    await page.goto('/' + lang + '/docs/guides/calculated-fields')
    const related = page.getByRole('main').locator('a[href$="/docs/fields/number#quantity"]')
    await expect(related).toHaveText(recipe)
    await expect(related).toHaveAttribute('href', recipePath)
    await related.press('Enter')
    await expect(page).toHaveURL(new RegExp(recipePath + '$'))
  })
}
