import { expect, test } from '@playwright/test'

const locales = [
  {
    lang: 'ru',
    scheme: 'dark',
    recipe: 'Подтверждение автозаполнения из провайдера',
    showSource: 'Исходник банка и адреса',
    showcase: 'Попробовать подтверждение автозаполнения на витрине (EN)',
    browserAutofill: 'Автозаполнение браузера',
    stale: 'устаревший ответ',
  },
  {
    lang: 'en',
    scheme: 'light',
    recipe: 'Confirm provider autofill',
    showSource: 'Bank and address example source',
    showcase: 'Try provider autofill review in the showcase',
    browserAutofill: 'Browser autocomplete',
    stale: 'stale response',
  },
] as const

for (const { lang, scheme, recipe, showSource, showcase, browserAutofill, stale } of locales) {
  test('Provider autofill · ' + lang, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: scheme })
    const recipePath = '/' + lang + '/docs/guides/field-watchers#confirm-provider-autofill'
    await page.goto(recipePath)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    const main = page.getByRole('main')
    await expect(main.locator('#confirm-provider-autofill')).toContainText(recipe)

    const example = main.locator('pre').filter({ hasText: 'function BankReview' })
    for (const token of ['ProviderAutofillReview', 'editRevision', 'resetKey', 'load(signal)', 'writePayment']) {
      await expect(example).toContainText(token)
    }
    await expect(main.getByRole('link', { name: browserAutofill, exact: true })).toBeVisible()
    await expect(main.getByText(stale, { exact: false }).first()).toBeVisible()
    const source = main.locator('details').filter({ hasText: showSource })
    await source.locator('summary').press('Enter')
    await expect(source.locator('pre').filter({ hasText: 'function ProviderFields' })).toContainText('AddressValue')

    const link = main.getByRole('link', { name: showcase })
    await expect(link).toHaveAttribute(
      'href',
      'https://forms-example.letar.best/examples/autofill#roadmap-confirm-autofill',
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

    await page.goto('/' + lang + '/docs/guides/dependent-selects')
    const related = page.getByRole('main').locator('a[href$="/docs/guides/field-watchers#confirm-provider-autofill"]')
    await expect(related).toHaveText(recipe)
    await related.press('Enter')
    await expect(page).toHaveURL(new RegExp(recipePath + '$'))
  })
}
