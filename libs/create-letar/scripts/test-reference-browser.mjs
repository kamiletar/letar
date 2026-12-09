import { expect } from '@playwright/test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { chromium } from 'playwright'

function safeError(error, ...secrets) {
  // Playwright может включить аргументы fill в текст ошибки.
  let message = String(error.message)
  for (const secret of secrets.filter(Boolean)) {
    message = message.replaceAll(secret, '[скрыто]')
  }
  return new Error(message)
}

export async function signUpWithBrowser(origin, { email, password, name }) {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    await page.goto(origin + '/account')
    await page.getByRole('button', { name: 'Создать аккаунт' }).press('Enter')
    await page.getByLabel('Имя').fill(name)
    await page.getByLabel('Почта').fill(email)
    const passwordInput = page.getByLabel('Пароль')
    await passwordInput.fill(password)
    await passwordInput.press('Tab')
    const submit = page.getByRole('button', { name: 'Зарегистрироваться' })
    await expect(submit).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByText(name, { exact: true })).toBeVisible()
    return (await page.context().cookies(origin)).map(({ name, value }) => `${name}=${value}`).join('; ')
  } catch (error) {
    throw safeError(error, password)
  } finally {
    await browser.close()
  }
}

export async function checkReferenceBrowser(origin, cookieHeader, secondAccount, { report, reportDir }) {
  const browser = await chromium.launch()
  let page
  try {
    const context = await browser.newContext()
    await context.addCookies(
      cookieHeader.split('; ').map((cookie) => {
        const separator = cookie.indexOf('=')
        return { name: cookie.slice(0, separator), value: cookie.slice(separator + 1), url: origin }
      }),
    )
    page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    report('Chromium: справочники и сохранность ввода после ошибки')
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
    report('Chromium: игра, версии, dirtyGuard и ограничение удаления')
    await checkGameBrowser(page, origin)
    report('Chromium: библиотека, смена аккаунта, фильтры и история URL')
    await checkLibraryBrowser(page, origin, secondAccount)
    assert.deepEqual(errors, [])
    console.log('Chromium: выбор, создание из поля, дубль, изменение и удаление.')
  } catch (error) {
    if (
      reportDir && page && !page.isClosed() && page.url().startsWith(origin + '/') && !page.url().includes('/account')
    ) {
      await page.screenshot({
        path: join(reportDir, 'browser-failure.png'),
        mask: [page.locator('input, textarea, [contenteditable]')],
        timeout: 3000,
      }).catch(() => {})
    }
    const cookieValues = cookieHeader.split('; ').map((cookie) => cookie.slice(cookie.indexOf('=') + 1))
    throw safeError(error, secondAccount.password, ...cookieValues)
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
  const release = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'PC', exact: true }) })
  await release.getByRole('button', { name: 'Добавить в библиотеку' }).click()
  await release.getByRole('button', { name: 'Добавить версию' }).click()
  await expect(release.getByText('В планах', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Удалить игру' }).click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm.getByRole('button', { name: 'Отмена' })).toBeFocused()
  await confirm.getByRole('button', { name: 'Подтвердить удаление' }).click()
  await expect(confirm.getByRole('alert')).toHaveText('Версия используется в библиотеке.')
  await confirm.getByRole('button', { name: 'Отмена' }).press('Enter')
  await release.getByRole('button', { name: 'Убрать из библиотеки' }).click()
  await release.getByRole('button', { name: 'Убрать версию', exact: true }).click()
  await expect(release.getByRole('button', { name: 'Добавить в библиотеку' })).toBeVisible()
  await page.getByRole('button', { name: 'Удалить игру' }).click()
  await confirm.getByRole('button', { name: 'Подтвердить удаление' }).click()
  await expect(page.getByRole('heading', { name: 'Библиотека игр' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Игра после правки' })).toHaveCount(0)
  console.log('Chromium: создание, защита изменений, ошибка строки, повторный submit, изменение и удаление игры.')
}

async function checkLibraryBrowser(page, origin, secondAccount) {
  await page.goto(origin + '/catalog')
  const archive = page.getByRole('link', { name: 'Архив полярной ночи' })
  await expect(archive).toBeVisible()
  const platform = page.locator('details').filter({ has: page.locator('summary', { hasText: 'Платформы' }) })
  await platform.locator('summary').click()
  await platform.getByRole('checkbox', { name: 'PlayStation 5' }).check()
  await page.getByLabel('Год от').fill('2024')
  await page.getByLabel('Локальный кооператив').selectOption('yes')
  await page.getByLabel('Сортировка').selectOption('newest')
  await page.getByRole('button', { name: 'Применить фильтры' }).click()
  await expect(page).toHaveURL(/platform=platform-ps5.*yearFrom=2024.*localCoop=yes.*sort=newest/)
  await expect(page.getByText('Всего: 1', { exact: true })).toBeVisible()
  await expect(archive).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Год от')).toHaveValue('2024')
  await expect(page.getByLabel('Сортировка')).toHaveValue('newest')
  await page.getByRole('button', { name: 'Сбросить' }).click()
  await expect(page).toHaveURL(/\/catalog$/)
  await page.goBack()
  await expect(page.getByLabel('Год от')).toHaveValue('2024')
  await page.goForward()
  await expect(page.getByLabel('Год от')).toHaveValue('')
  const search = page.getByLabel('Поиск по названию')
  await search.fill('ничего')
  await expect(page.getByText('По этим фильтрам ничего не найдено.')).toBeVisible()
  const { promise: response, resolve: releaseResponse } = Promise.withResolvers()
  await page.route(
    (url) => url.pathname === '/api/game-lists/catalog' && url.searchParams.get('q') === 'архив',
    async (route) => {
      await response
      await route.fulfill({ status: 503 })
    },
    { times: 1 },
  )
  try {
    await search.fill('архив')
    await expect(page.getByRole('status').filter({ hasText: 'Загружаем список…' })).toBeVisible()
  } finally {
    releaseResponse()
  }
  await expect(page.getByRole('alert').filter({ hasText: 'Не удалось загрузить список.' })).toBeVisible()
  await expect(search).toHaveValue('архив')
  await page.getByRole('button', { name: 'Повторить' }).click()
  await expect(archive).toBeVisible()
  await page.goBack()
  await expect(search).toHaveValue('')
  await page.goForward()
  await expect(search).toHaveValue('архив')
  await archive.click()
  const pc = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'PC', exact: true }) })
  await pc.getByRole('button', { name: 'Добавить в библиотеку' }).click()
  await pc.getByLabel('Статус').selectOption('PLAYING')
  await pc.getByLabel('Оценка').fill('0')
  await pc.getByLabel('Заметка').fill('Браузерная личная заметка')
  await pc.getByRole('button', { name: 'Добавить версию' }).click()
  await expect(pc.getByText('Играю · 0/10')).toBeVisible()
  await page.goto(origin + '/library?sort=rating-desc')
  const entry = page.getByRole('listitem').filter({ hasText: 'Архив полярной ночи' })
  await expect(entry.getByText('Браузерная личная заметка')).toBeVisible()
  await entry.getByRole('button', { name: 'Изменить запись' }).click()
  await entry.getByLabel('Статус').selectOption('COMPLETED')
  await entry.getByLabel('Оценка').fill('')
  await entry.getByLabel('Заметка').fill('Проверено редактирование')
  await entry.getByRole('button', { name: 'Сохранить запись' }).click()
  await expect(entry.getByText('Пройдено', { exact: true })).toBeVisible()
  await expect(entry.getByText('Проверено редактирование')).toBeVisible()
  await page.goto(origin + '/library?platform=platform-ps5')
  await expect(page.getByText('По этим фильтрам ничего не найдено.')).toBeVisible()
  await page.goto(origin + '/library?sort=rating-desc')
  await expect(entry.getByText('Проверено редактирование')).toBeVisible()
  await page.getByRole('link', { name: 'Учётная запись' }).click()
  await page.getByRole('button', { name: 'Выйти' }).click()
  await page.getByLabel('Почта').fill(secondAccount.email)
  await page.getByLabel('Пароль').fill(secondAccount.password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByText('Fixture b', { exact: true })).toBeVisible()
  await page.goto(origin + '/library?sort=rating-desc')
  await expect(page.getByText('В вашей библиотеке пока нет версий.', { exact: false })).toBeVisible()
  await expect(page.getByText('Проверено редактирование')).toHaveCount(0)
  await page.goto(origin + '/games/demo-archive')
  await pc.getByRole('button', { name: 'Добавить в библиотеку' }).click()
  await pc.getByRole('button', { name: 'Добавить версию' }).click()
  await expect(pc.getByText('В планах', { exact: true })).toBeVisible()
  await pc.getByRole('button', { name: 'Убрать из библиотеки' }).click()
  await pc.getByRole('button', { name: 'Убрать версию', exact: true }).click()
  await expect(pc.getByRole('button', { name: 'Добавить в библиотеку' })).toBeVisible()
  console.log('Chromium: URL, Back/Forward, поиск, сохранение версии, оценка 0 и смена аккаунта.')
}
