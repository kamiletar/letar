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
    await checkGameBrowser(page, origin)
    assert.deepEqual(errors, [])
    console.log('Chromium: выбор, создание из поля, дубль, изменение и удаление.')
  } finally {
    await browser.close()
  }
}

async function checkGameBrowser(page, origin) {
  await page.goto(origin + '/')
  await page.getByRole('link', { name: 'Добавить игру' }).click()
  const title = page.getByRole('textbox', { name: 'Название' })
  await title.fill('Игра из Chromium')
  await page.getByRole('link', { name: 'Каталог', exact: true }).click()
  await expect(page.getByRole('alertdialog').or(page.getByRole('dialog'))).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(title).toHaveValue('Игра из Chromium')

  const add = page.getByRole('button', { name: 'Добавить версию' })
  await add.click()
  await add.click()
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  const versions = page.getByRole('group', { name: 'Платформенная версия' })
  const first = versions.nth(0)
  const second = versions.nth(1)
  const choosePlatform = async (row, name) => {
    const select = row.getByRole('combobox', { name: 'Платформа' })
    await select.click()
    const listbox = await select.getAttribute('aria-controls')
    assert.ok(listbox)
    await page.locator(`[id="${listbox}"]`).getByRole('option', { name }).click()
  }
  await choosePlatform(first, /^PC/)
  await first.getByLabel('Год', { exact: true }).fill('2024')
  await first.getByLabel('Локальный кооператив').selectOption('false')
  await first.getByLabel('Сетевой кооператив').selectOption('true')
  await first.getByLabel('Сетевые игроки').fill('8')

  await choosePlatform(second, /^PC/)
  const save = page.getByRole('button', { name: 'Сохранить игру' })
  await save.click()
  await expect(second.getByText('Для этой платформы уже есть версия.', { exact: true })).toBeVisible()
  await expect(first.getByLabel('Сетевые игроки')).toHaveValue('8')
  await expect(title).toHaveValue('Игра из Chromium')
  await choosePlatform(second, /PlayStation 5/)
  await second.getByLabel('Локальный кооператив').selectOption('true')
  await second.getByLabel('Локальные игроки').fill('4')
  await second.getByLabel('Локальный кооператив').selectOption('unknown')
  await expect(second.getByLabel('Локальные игроки')).toHaveCount(0)

  let saves = 0
  page.on('request', (request) => {
    if (
      new URL(request.url()).pathname === '/games/new' && request.method() === 'POST'
      && request.headers()['next-action']
    ) { saves++ }
  })
  await save.evaluate((button) => {
    button.click()
    button.click()
  })
  await expect(page.getByRole('heading', { name: 'Игра из Chromium' })).toBeVisible({ timeout: 20_000 })
  assert.equal(saves, 1)
  await expect(page.getByText('Сетевой кооператив: до 8 игроков')).toBeVisible()
  await expect(page.getByText('Локальный кооператив: неизвестно')).toBeVisible()

  await page.getByRole('link', { name: 'Редактировать игру' }).click()
  await expect(first.getByRole('combobox', { name: 'Платформа' })).toBeDisabled({ timeout: 20_000 })
  await expect(first.getByLabel('Сетевые игроки')).toHaveValue('8')
  await second.getByRole('button', { name: 'Убрать версию' }).click()
  await title.fill('Игра после правки')
  await save.click()
  await expect(page.getByRole('heading', { name: 'Игра после правки' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'PlayStation 5' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Удалить игру' }).click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm.getByRole('button', { name: 'Отмена' })).toBeFocused()
  await confirm.getByRole('button', { name: 'Подтвердить удаление' }).click()
  await expect(page.getByRole('heading', { name: 'Библиотека игр' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Игра после правки' })).toHaveCount(0)
  console.log('Chromium: создание, защита изменений, ошибка строки, повторный submit, изменение и удаление игры.')
}
