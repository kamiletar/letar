import { expect, test } from '@playwright/test'

const locales = [
  {
    lang: 'ru',
    scheme: 'dark',
    recipe: 'Сводка с возвратом к редактированию',
    showSource: 'Исходник шагов и возврата к строке',
    showcase: 'Попробовать сводку на витрине (EN)',
    emptyValue: 'Не указано',
    pickup: 'Самовывоз',
  },
  {
    lang: 'en',
    scheme: 'light',
    recipe: 'Review before submission',
    showSource: 'Source for steps and returning to a row',
    showcase: 'Try the editable review in the showcase',
    emptyValue: 'Not specified',
    pickup: 'Pickup',
  },
] as const

for (const { lang, scheme, recipe, showSource, showcase, emptyValue, pickup } of locales) {
  test('Editable review · ' + lang, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: scheme })
    const recipePath = '/' + lang + '/docs/guides/readonly-view#review-before-submission'
    await page.goto(recipePath)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    const main = page.getByRole('main')
    await expect(main.locator('#review-before-submission')).toContainText(recipe)

    const projection = main.locator('pre').filter({ hasText: 'function RecipientPreview' })
    for (const token of ['Form.Subscribe', 'FormReadOnlyView', 'amount: 0', 'amount ??', emptyValue, pickup]) {
      await expect(projection).toContainText(token)
    }
    const source = main.locator('details').filter({ hasText: showSource })
    await source.locator('summary').press('Enter')
    await expect(source.locator('pre').filter({ hasText: 'function ReviewSteps' })).toContainText('goToStep')
    await expect(source.locator('pre').filter({ hasText: 'function ReviewSteps' })).toContainText('focusOnMount')

    const link = main.getByRole('link', { name: showcase })
    await expect(link).toHaveAttribute('href', 'https://forms-example.letar.best/examples/readonly#roadmap-review-edit')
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

    await page.goto('/' + lang + '/docs/guides/multi-step')
    const related = page.getByRole('main').locator('a[href$="/docs/guides/readonly-view#review-before-submission"]')
    await expect(related).toHaveText(recipe)
    await related.press('Enter')
    await expect(page).toHaveURL(new RegExp(recipePath + '$'))
  })
}
