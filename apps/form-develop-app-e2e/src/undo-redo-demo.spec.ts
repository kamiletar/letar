import { expect, test } from '@playwright/test'

test.describe('Undo/Redo Demo', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/undo-redo-demo')
    await page.locator('h1, h2').first().waitFor()
  })

  test('страница загружается', async ({ page }) => {
    await expect(page.getByText('useFormHistory')).toBeVisible()
  })

  test('показывает API документацию', async ({ page }) => {
    await expect(page.getByText('HistoryControls')).toBeVisible()
    await expect(page.getByText('Ctrl+Z')).toBeVisible()
  })

  test('показывает keyboard shortcuts', async ({ page }) => {
    await expect(page.getByText('Ctrl+Z')).toBeVisible()
    await expect(page.getByText('Ctrl+Y')).toBeVisible()
  })

  test('показывает когда использовать', async ({ page }) => {
    await expect(page.getByText('CMS')).toBeVisible()
    await expect(page.getByText('RichText')).toBeVisible()
  })

  test('отмена и повтор заголовка сохраняют введённый пароль', async ({ page }) => {
    await expect(page.getByText('1/1', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Заменить' }).click()
    const password = page.getByLabel('Пароль', { exact: true })
    await password.fill('demo-password')
    const title = page.getByRole('textbox', { name: 'Заголовок' })
    await title.fill('Новый заголовок')
    const undo = page.getByRole('button', { name: 'Undo (Ctrl+Z)' })
    await expect(undo).toBeEnabled()
    await undo.click()
    await expect(title).toHaveValue('Черновик')
    await expect(password).toHaveValue('demo-password')
    await page.getByRole('button', { name: 'Redo (Ctrl+Y)' }).click()
    await expect(title).toHaveValue('Новый заголовок')
    await expect(password).toHaveValue('demo-password')
  })
})
