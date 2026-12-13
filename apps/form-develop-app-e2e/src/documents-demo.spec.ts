import { expect, test } from '@playwright/test'

test('Документы физлица сохраняют серию, номер и код подразделения', async ({ page }) => {
  await page.goto('/documents-demo')
  const form = page.locator('form').filter({ has: page.getByRole('textbox', { name: 'Паспорт', exact: true }) })
  const passport = form.getByRole('textbox', { name: 'Паспорт', exact: true })
  await passport.pressSequentially('1234567890')
  await expect(passport).toHaveValue('12 34 567890')
  const code = form.getByRole('textbox', { name: 'Код подразделения' })
  await code.pressSequentially('123456')
  await expect(code).toHaveValue('123-456')
  await form.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.locator('code').filter({ hasText: '"passport"' })).toContainText(/12\s*34\s*567890/)
})

test('Поиск города по сокращению и выбор клавиатурой', async ({ page }) => {
  await page.goto('/city-demo')
  const input = page.getByRole('combobox').first()
  await input.click()
  await input.pressSequentially('спб')
  // Петербург есть и в начальном списке. Дождаться именно отфильтрованной выдачи.
  await expect(page.getByRole('option').first()).toContainText('Санкт-Петербург')
  await input.press('ArrowDown')
  await input.press('Enter')
  await expect(input).toHaveValue('Санкт-Петербург')
})

test('Правка середины телефона сохраняет позицию курсора', async ({ page }) => {
  await page.goto('/masked-demo')
  const phone = page.locator('[data-field-name="phoneRu"]')
  await phone.fill('+79001234567')
  await expect(phone).toHaveValue('+7 (900) 123-45-67')
  await phone.evaluate((input: HTMLInputElement) => input.setSelectionRange(6, 6))
  await phone.press('Backspace')
  await phone.press('8')
  await expect(phone).toHaveValue('+7 (980) 123-45-67')
  await expect.poll(() => phone.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(6)
})

test('Все 11 реквизитов имеют отдельную подпись и принимают ввод', async ({ page }) => {
  await page.goto('/documents-demo')
  for (
    const [label, digits] of [
      ['ИНН', '7707083893'],
      ['КПП', '770701001'],
      ['ОГРН', '1027700132195'],
      ['БИК', '044525225'],
      ['Расчётный счёт', '40702810038000000001'],
      ['Корр. счёт', '30101810400000000225'],
      ['СНИЛС', '11223344595'],
      ['Паспорт', '1234567890'],
      ['Загранпаспорт', '750123456'],
      ['Код подразделения', '770001'],
    ] as const
  ) {
    const input = page.getByRole('textbox', { name: label, exact: true })
    await input.fill(digits)
    await expect.poll(async () => (await input.inputValue()).replace(/\D/g, '')).toBe(digits)
  }
  const birth = page.getByRole('textbox', { name: 'Свидетельство о рождении' })
  await birth.fill('II-МЮ № 123456')
  await expect(birth).toHaveValue(/II.*МЮ.*123456/)
})

test('У даты и времени разные подписи и последовательная навигация', async ({ page }) => {
  await page.goto('/advanced-demo')
  const date = page.getByRole('textbox', { name: 'Appointment Date' })
  const time = page.getByRole('textbox', { name: 'Appointment Time' })
  await expect(date).toHaveAttribute('id', /.+-date$/)
  await expect(time).toHaveAttribute('id', /.+-time$/)
  await date.focus()
  // Браузеры по-разному обходят сегменты нативной даты и кнопку календаря.
  for (let i = 0; i < 6 && await date.evaluate((el) => el === document.activeElement); i++) {
    await page.keyboard.press('Tab')
  }
  await expect(time).toBeFocused()
})
