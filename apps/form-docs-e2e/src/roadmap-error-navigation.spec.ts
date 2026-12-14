import { expect, test } from '@playwright/test'

const locales = [
  {
    lang: 'ru',
    scheme: 'dark',
    recipe: 'Переход от ошибки к полю',
    showcase: 'Попробовать переход к полю на витрине (EN)',
    unavailable: 'Поле больше недоступно',
    global: 'Общая ошибка без пути',
  },
  {
    lang: 'en',
    scheme: 'light',
    recipe: 'Navigate from an error to its field',
    showcase: 'Try error navigation in the showcase',
    unavailable: 'The field is no longer available',
    global: 'A form-level error without a path',
  },
] as const

for (const { lang, scheme, recipe, showcase, unavailable, global } of locales) {
  test('Form.Errors · ' + lang, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto('/' + lang + '/docs/api/form-component#formerrors')
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    const main = page.getByRole('main')
    await expect(main.locator('#formerrors')).toContainText('Form.Errors')
    await expect(main.getByRole('heading', { name: recipe })).toBeVisible()
    const snippet = main.locator('pre').filter({ hasText: 'function NavigateErrors' })
    await expect(snippet).toContainText('FormErrorsProps')
    await expect(snippet).toContainText('resolveFieldNavigation')
    await expect(snippet).toContainText('AbortSignal')
    await expect(snippet).toContainText('rows[1].email')
    await expect(snippet).toContainText("scrollIntoView({ block: 'center' })")
    await expect(main.getByText(global, { exact: false }).first()).toBeVisible()
    await expect(main.getByText(unavailable, { exact: false }).first()).toBeVisible()
    const link = main.getByRole('link', { name: showcase })
    await expect(link).toHaveAttribute(
      'href',
      'https://forms-example.letar.best/examples/server-errors#roadmap-error-navigation',
    )
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
    await link.focus()
    await expect(link).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(link).not.toBeFocused()
    // Настройка табуляции WebKit в тестовом окружении пропускает обычные ссылки.
    if (browserName !== 'webkit') {
      await page.keyboard.press('Tab')
      await expect(link).toBeFocused()
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)

    for (const guide of ['server-errors', 'multi-step']) {
      await page.goto('/' + lang + '/docs/guides/' + guide)
      const recipeLink = page.getByRole('main').locator('a[href$="/docs/api/form-component#formerrors"]')
      await expect(recipeLink).toBeVisible()
      await expect(recipeLink).toHaveText(recipe)
      await recipeLink.press('Enter')
      await expect(page).toHaveURL(new RegExp('/' + lang + '/docs/api/form-component#formerrors$'))
    }
  })
}
