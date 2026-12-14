import { expect, test } from '@playwright/test'

const locales = [
  {
    lang: 'ru',
    scheme: 'dark',
    recipe: 'Ввод и проверка госномера',
    source: 'Исходник поля в песочнице',
    showcase: 'Попробовать ввод госномера на витрине (EN)',
  },
  {
    lang: 'en',
    scheme: 'light',
    recipe: 'Vehicle registration plate',
    source: 'Sandbox field source',
    showcase: 'Try the registration plate field in the showcase',
  },
] as const

for (const { lang, scheme, recipe, source, showcase } of locales) {
  test('Vehicle registration plate · ' + lang, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: scheme })
    const recipePath = '/' + lang + '/docs/guides/masks#plate-number'

    await page.goto(recipePath)
    const html = page.locator('html')
    await expect(html).toHaveAttribute('lang', lang)
    await expect(html).toHaveClass(new RegExp(scheme))
    const main = page.getByRole('main')
    await expect(main.locator('#plate-number')).toContainText(recipe)

    const example = main.locator('pre').filter({ hasText: 'function PlateNumberForm' })
    for (const token of ['zRu.plateNumber()', 'Form.Document.PlateNumber', 'onSubmit']) {
      await expect(example).toContainText(token)
    }
    for (const sample of ['А 123 ВС 77', 'А123ВС77', 'А123ВС799', 'А 123 ВZ 7!']) {
      await expect(main.getByText(sample, { exact: true }).first()).toBeVisible()
    }

    const details = main.locator('details').filter({ hasText: source })
    await details.locator('summary').press('Enter')
    await expect(details.locator('pre').filter({ hasText: 'function PlateNumberDemo' })).toContainText(
      'submitted-plate',
    )

    const link = main.getByRole('link', { name: showcase })
    await expect(link).toHaveAttribute(
      'href',
      'https://forms-example.letar.best/examples/documents#roadmap-plate-number',
    )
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

    await page.goto('/' + lang + '/docs/guides/russian-documents')
    const related = page.getByRole('main').locator('a[href$="/docs/guides/masks#plate-number"]')
    await expect(related).toHaveText(recipe)
    await expect(related).toHaveAttribute('href', recipePath)
    await related.press('Enter')
    await expect(page).toHaveURL(new RegExp(recipePath + '$'))
  })
}
