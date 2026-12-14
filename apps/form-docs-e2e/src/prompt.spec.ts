import { expect, test } from '@playwright/test'

for (const lang of ['ru', 'en']) {
  test('Запросы помощникам · ' + lang, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async () => {
            throw new Error('denied')
          },
        },
      })
    )
    await page.goto('/' + lang + '/docs/guides/mcp')
    const preview = page.getByRole('textbox', { name: lang === 'ru' ? 'Текст запроса' : 'Prompt text' })
    const select = page.getByRole('combobox', { name: lang === 'ru' ? 'Стек форм' : 'Forms stack' })
    const assistant = page.getByRole('combobox', { name: lang === 'ru' ? 'Помощник' : 'Assistant' })
    for (const key of ['vue-shadcn', 'angular', 'react-chakra']) {
      await select.selectOption(key)
      for (const name of ['Claude', 'Codex']) {
        await assistant.selectOption(name)
        await expect(preview).toHaveValue(new RegExp(name + '.*variant=' + key, 's'))
        await page.getByRole('button', { name: lang === 'ru' ? 'Копировать запрос' : 'Copy prompt' }).click()
        await expect(preview).toBeFocused()
        expect(
          await preview.evaluate((el: HTMLTextAreaElement) => el.selectionEnd - el.selectionStart === el.value.length),
        ).toBe(true)
      }
    }
  })
}
