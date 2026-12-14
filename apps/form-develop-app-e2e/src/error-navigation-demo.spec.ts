import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 360, height: 740 } })

test.beforeEach(async ({ page }) => {
  await page.goto('/error-navigation-demo')
  await expect(async () => {
    await page.getByRole('button', { name: 'Проверить форму' }).click()
    await expect(page.getByRole('button', { name: 'Перейти к полю' })).toHaveCount(3, { timeout: 1000 })
  }).toPass({ timeout: 12000 })
})

test('переходит к нужной строке после перестановки и убирает ошибку удалённой строки', async ({ page }) => {
  const actions = page.getByRole('button', { name: 'Перейти к полю' })
  await page.getByRole('button', { name: 'Поменять строки местами' }).click()
  await actions.first().press('Enter')
  const firstContact = page.getByRole('textbox', { name: 'Email, Альфа' })
  await expect(firstContact).toBeFocused()
  const unobscured = await firstContact.evaluate((input) => {
    const rect = input.getBoundingClientRect()
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === input
  })
  expect(unobscured).toBe(true)
  await actions.nth(1).press('Enter')
  await expect(page.getByRole('textbox', { name: 'Email, Бета' })).toBeFocused()
  await page.getByRole('button', { name: 'Удалить Бету' }).click()
  await expect(page.getByRole('textbox', { name: 'Email, Бета' })).toHaveCount(0)
  await expect(page.getByRole('listitem').filter({ hasText: 'Введите адрес электронной почты' })).toHaveCount(1)
  await actions.first().press('Enter')
  await expect(firstContact).toBeFocused()
})

test('сохраняет фокус в сводке, если цель удалена до открытия вкладки', async ({ page }) => {
  const second = page.getByRole('listitem').filter({ hasText: 'Введите адрес электронной почты' }).nth(1)
    .getByRole('button', { name: 'Перейти к полю' })
  await second.focus()
  await second.evaluate((button) => {
    if (!(button instanceof HTMLButtonElement)) { throw new Error('Кнопка перехода к полю отсутствует') }
    const remove = Array.from(document.querySelectorAll('button')).find((candidate) =>
      candidate.textContent?.trim() === 'Удалить Бету'
    )
    button.click()
    remove?.click()
  })
  await expect(page.getByText('Поле больше недоступно')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Пожалуйста, исправьте следующие ошибки:' })).toBeFocused()
})

test('открывает шаг и фокусирует дату внутри диалога', async ({ page }) => {
  await page.getByRole('listitem').filter({ hasText: 'Укажите дату встречи' })
    .getByRole('button', { name: 'Перейти к полю' }).press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Дата встречи' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('textbox', { name: 'Встреча Дата' })).toBeFocused()
})
