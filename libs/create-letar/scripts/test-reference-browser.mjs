import { expect } from '@playwright/test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

export async function checkReferenceBrowser(origin, cookieHeader) {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext()
    await context.addCookies(
      cookieHeader.split('; ').map((cookie) => {
        const separator = cookie.indexOf('=')
        return { name: cookie.slice(0, separator), value: cookie.slice(separator + 1), url: origin }
      }),
    )
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(origin + '/references/selection')
    const genres = page.getByRole('group', { name: 'Жанры' })
    await genres.getByRole('button', { name: 'Добавить поле' }).click()
    const existing = genres.getByRole('combobox', { name: 'Жанр' }).first()
    await existing.fill('Приключение')
    await page.getByRole('option', { name: 'Приключение', exact: true }).click()

    await genres.getByRole('button', { name: 'Добавить поле' }).click()
    const created = genres.getByRole('combobox', { name: 'Жанр' }).nth(1)
    await created.fill('Браузерный жанр')
    await page.getByRole('option', { name: /Добавить.*Браузерный жанр/ }).click()
    const dialog = page.getByRole('dialog')
    const name = dialog.getByRole('textbox', { name: 'Название' })
    await expect(name).toHaveValue('Браузерный жанр')
    await name.fill('Приключение')
    await dialog.getByRole('button', { name: 'Добавить', exact: true }).click()
    await expect(dialog.getByText('Это название уже занято.', { exact: true }).first()).toBeVisible()
    await expect(name).toHaveValue('Приключение')
    await name.fill('Браузерный жанр')
    await dialog.getByRole('button', { name: 'Добавить', exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(created).toHaveValue('Браузерный жанр')
    await expect(existing).toHaveValue('Приключение')
    await genres.getByRole('button', { name: /(?:Edit|Изменить).*Браузерный жанр/ }).click()
    await expect(name).toHaveValue('Браузерный жанр')
    await name.fill('Жанр после правки из поля')
    await dialog.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(created).toHaveValue('Жанр после правки из поля')

    const studios = page.getByRole('group', { name: 'Студии' })
    await studios.getByRole('button', { name: 'Добавить поле' }).click()
    await studios.getByRole('combobox', { name: 'Студия' }).fill('Тихая орбита')
    await page.getByRole('option', { name: 'Тихая орбита', exact: true }).click()
    await page.getByRole('combobox', { name: 'Платформа' }).click()
    await page.getByRole('option', { name: /PlayStation 5/ }).click()
    await page.getByRole('button', { name: 'Проверить выбор' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Выбрано жанров:' })).toContainText(
      'Выбрано жанров: 2. Студий: 1.',
    )

    await page.goto(origin + '/references/genres')
    const row = page.getByRole('listitem').filter({ hasText: 'Жанр после правки из поля' })
    await row.getByRole('button', { name: 'Изменить' }).click()
    await row.getByRole('textbox', { name: 'Название' }).fill('Переименованный жанр')
    await row.getByRole('button', { name: 'Сохранить' }).click()
    const updated = page.getByRole('listitem').filter({ hasText: 'Переименованный жанр' })
    await updated.getByRole('button', { name: 'Удалить' }).click()
    await updated.getByRole('button', { name: 'Подтвердить удаление' }).click()
    await expect(updated).toHaveCount(0)
    assert.deepEqual(errors, [])
    console.log('Chromium: выбор, создание из поля, дубль, изменение и удаление.')
  } finally {
    await browser.close()
  }
}
