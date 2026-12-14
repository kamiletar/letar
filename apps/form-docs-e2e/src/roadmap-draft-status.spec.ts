import { expect, test } from '@playwright/test'

const locales = [
  {
    lang: 'ru',
    scheme: 'dark',
    recipe: 'Состояние локального черновика и повтор записи',
    showcase: 'Попробовать статус черновика на витрине (EN)',
    failure: 'Последние изменения не сохранены',
    distinction: 'успешный ответ сервера',
  },
  {
    lang: 'en',
    scheme: 'light',
    recipe: 'Local draft status and retry',
    showcase: 'Try local draft retry in the showcase',
    failure: 'Your latest changes were not saved.',
    distinction: 'successful server response',
  },
] as const

for (const { lang, scheme, recipe, showcase, failure, distinction } of locales) {
  test('Draft status · ' + lang, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: scheme })
    const recipePath = '/' + lang + '/docs/guides/persistence#local-draft-status-and-retry'
    await page.goto(recipePath)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    const main = page.getByRole('main')
    await expect(main.locator('#local-draft-status-and-retry')).toContainText(recipe)
    const formSnippet = main.locator('pre').filter({ hasText: 'function DraftForm' })
    await expect(formSnippet).toContainText('showStatus: true')
    await expect(formSnippet).toContainText('excludeFields')
    expect(await formSnippet.textContent()).toContain('draftKey')
    const hookSnippet = main.locator('pre').filter({ hasText: 'function LocalDraftEditor' })
    for (const token of ['useFormPersistence', 'saveValues', 'savedAt', 'serialization', 'retry', 'clearSavedData']) {
      await expect(hookSnippet).toContainText(token)
    }
    await expect(main.getByText(failure, { exact: false }).first()).toBeVisible()
    await expect(main.getByText(distinction, { exact: false }).first()).toBeVisible()
    const link = main.getByRole('link', { name: showcase })
    await expect(link).toHaveAttribute(
      'href',
      'https://forms-example.letar.best/examples/persistence#roadmap-draft-status',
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

    await page.goto('/' + lang + '/docs/guides/offline')
    const related = page.getByRole('main').locator('a[href$="/docs/guides/persistence#local-draft-status-and-retry"]')
    await expect(related).toHaveText(recipe)
    await related.press('Enter')
    await expect(page).toHaveURL(new RegExp(recipePath + '$'))
  })
}
