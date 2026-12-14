import { expect, test } from '@playwright/test'

for (const width of [320, 390]) {
  test(`каталог: клавиатурные переходы при ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/examples/all-fields')
    await expect(page.locator('.tiptap[contenteditable]')).toBeVisible()
    const name = page.getByRole('textbox', { name: 'String', exact: true })
    await name.fill('Demo field')
    const index = page.getByRole('navigation', { name: 'Field groups' })
    const dateLink = index.getByRole('link', { name: 'Date & Time' })
    await dateLink.focus()
    await page.keyboard.press('Enter')
    const date = page.getByRole('heading', { name: 'Date & Time' })
    await expect(date).toBeFocused()
    await expect(date).toBeInViewport()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Back to field groups' }).nth(4)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(index).toBeFocused()
    await expect(name).toHaveValue('Demo field')
    await page.goto('/examples/all-fields#date-time')
    await expect(date).toBeInViewport()
  })
}

test('каталог: поиск и фокус поля с клавиатуры', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/examples/all-fields')
  await expect(page.locator('.tiptap[contenteditable]')).toBeVisible()
  const name = page.getByRole('textbox', { name: 'String', exact: true })
  await name.fill('Demo field')
  const search = page.getByRole('textbox', { name: 'Search fields' })
  await search.fill('CuRrEnCy')
  await expect(page.getByText('2 matching fields', { exact: true })).toBeVisible()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const result = page.getByRole('link', { name: 'Currency (RUB) · Number Fields', exact: true })
  const price = page.locator('#field-price input')
  await expect(result).toBeFocused()
  for (const amount of ['42', '73']) {
    await result.press('Enter')
    await expect(page).toHaveURL(/all-fields#field-price$/)
    await expect(price).toBeInViewport()
    await expect(price).toBeFocused()
    // Проверяем, что после перехода ввод действительно попадает в поле.
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type(amount)
    await expect(price).toHaveValue(new RegExp(amount))
  }
  await page.goBack()
  await expect(page).toHaveURL(/examples\/all-fields$/)
  await expect(search).toHaveValue('CuRrEnCy')
  await search.fill('qqqzzz')
  await expect(page.getByText('No matching fields', { exact: true })).toBeVisible()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(search).toHaveValue('')
  await expect(name).toHaveValue('Demo field')
})

test('галерея рецептов помещается на 320px и ведёт к пяти демо', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/examples/recipes')
  await expect(page.getByRole('heading', { name: 'Browse recipes' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  for (
    const [title, hash, heading] of [
      ['Registration', 'registration', 'Registration Form'],
      ['Profile editing', 'profile', 'Profile Edit Form'],
      ['Checkout', 'checkout', 'Checkout Form'],
    ]
  ) {
    await page.getByRole('link', { name: title, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`#${hash}$`))
    const section = page.getByRole('heading', { name: heading, exact: true })
    await expect(section).toBeInViewport()
    await page.reload()
    await expect(section).toBeInViewport()
    await section.locator('..').getByRole('link', { name: 'Back to recipes' }).click()
    await expect(page.getByRole('heading', { name: 'Browse recipes' })).toBeInViewport()
  }
  await expect(page.getByRole('link', { name: 'Product CRUD', exact: true })).toHaveAttribute('href', '/products')
  await page.getByRole('link', { name: 'Survey', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Survey Fields', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Back to recipes' }).click()
  await expect(page.getByRole('heading', { name: 'Browse recipes' })).toBeInViewport()
})

test('каталог: значения группы обновляются и скрывают чувствительные поля', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/examples/all-fields')
  await expect(page.locator('.tiptap[contenteditable]')).toBeVisible()
  const numbers = page.locator('details').filter({ hasText: 'Group values · Number Fields' })
  await numbers.getByText('Group values · Number Fields', { exact: true }).click()
  const quantity = page.locator('#field-quantity input')
  await quantity.fill('23')
  await expect(quantity).toBeFocused()
  await expect(numbers.locator('pre')).toContainText('"quantity": 23')
  await expect(numbers.locator('pre')).toBeInViewport()
  await numbers.locator('summary').click()
  await expect(numbers.locator('pre')).toBeHidden()
  await numbers.locator('summary').click()
  await expect(numbers.locator('pre')).toContainText('"quantity": 23')
  const secret = 'demonstration-secret'
  await page.locator('#field-password input').fill(secret)
  const text = page.locator('details').filter({ hasText: 'Group values · Text Fields' })
  await text.locator('summary').click()
  const all = page.locator('details').filter({ hasText: 'All form values' })
  await all.locator('summary').click()
  await expect(all.locator('pre')).toContainText('"quantity": 23')
  for (const preview of [text, all]) {
    await expect(preview.locator('pre')).toContainText('"password": "[hidden]"')
    await expect(preview.locator('pre')).not.toContainText(secret)
  }
})

test('отладчик различает посещение, изменение, ошибку и отправку', async ({ page }) => {
  await page.goto('/examples/debug-values')
  const title = page.getByRole('textbox', { name: 'Название', exact: true })
  const titleState = page.getByRole('row', { name: /^Название / })
  await title.focus()
  await page.keyboard.press('Tab')
  await expect(titleState.getByRole('cell').last()).toHaveText('Да')
  await expect(titleState.getByRole('cell').nth(2)).toHaveText('Нет')
  await title.fill('')
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await expect(titleState).toContainText('Введите название')
  await expect(titleState.getByRole('cell').nth(2)).toHaveText('Да')
  await title.fill('Демо')
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await expect(page.getByText('Отправка…', { exact: true })).toBeVisible()
  await expect(page.getByText('Демо отправлено', { exact: true })).toBeVisible()
})

test('отправку после временного сбоя можно повторить с тем же email', async ({ page }) => {
  await page.goto('/examples/server-errors')
  const demo = page.locator('form').first()
  const email = demo.getByRole('textbox', { name: 'Email' })
  await email.fill('taken@example.com')
  await demo.getByRole('button', { name: 'Создать', exact: true }).click()
  await expect(demo.getByText('Этот email уже зарегистрирован').first()).toBeVisible()
  await email.fill('ready@example.com')
  await demo.getByRole('button', { name: 'Создать', exact: true }).click()
  await expect(demo.getByText('Демо: пользователь создан')).toBeVisible()
  await email.fill('retry@example.com')
  await demo.getByRole('button', { name: 'Создать', exact: true }).click()
  await expect(demo.getByText(/Временный сбой/).first()).toBeVisible()
  await expect(email).toHaveValue('retry@example.com')
  await demo.getByRole('button', { name: 'Повторить отправку', exact: true }).click()
  await expect(demo.getByText('Демо: пользователь создан')).toHaveCount(1)
})

for (const mode of ['simulated', 'disconnected']) {
  test(`очередь: ровно одно подтверждение после восстановления (${mode})`, async ({ page, context }) => {
    await page.goto('/examples/offline')
    const process = page.getByRole('button', { name: 'Process demo queue' })
    if (mode === 'simulated') {
      await page.getByRole('button', { name: 'Simulate Offline', exact: true }).click()
    } else {
      await context.setOffline(true)
    }
    await page.getByRole('textbox', { name: 'Report Title' }).fill('Demo inspection')
    await page.getByRole('textbox', { name: 'Location' }).fill('Demo warehouse')
    await page.getByRole('textbox', { name: 'Notes' }).fill('Synthetic report')
    await page.getByRole('button', { name: 'Save Offline' }).click()
    await expect(page.getByText(/^Saved locally/)).toBeVisible()
    await expect(process).toBeDisabled()
    await expect(page.getByText(/Confirmed by the demo/)).toHaveCount(0)
    if (mode === 'simulated') {
      await page.getByRole('button', { name: 'Stop Simulating Offline' }).click()
    } else {
      await context.setOffline(false)
    }
    await expect(page.getByText('1 demo report(s) waiting to sync.')).toBeVisible()
    await process.click()
    await expect(page.getByText('Processing queued reports…')).toBeVisible()
    await expect(page.getByText('Confirmed by the demo: 1 report.')).toHaveCount(1)
    await expect(page.getByText('0 demo report(s) waiting to sync.')).toBeVisible()
    await expect(process).toBeDisabled()
  })
}

test('черновик восстанавливается после обновления и очищается отдельно', async ({ page }) => {
  await page.goto('/examples/persistence')
  const title = page.getByRole('textbox', { name: 'Title', exact: true })
  await title.fill('Synthetic draft')
  await page.getByRole('button', { name: 'Save Draft', exact: true }).click()
  await expect(page.getByText('Draft saved in this browser.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Draft restored from this browser.')).toBeVisible()
  await expect(title).toHaveValue('Synthetic draft')
  await page.getByRole('button', { name: 'Clear Draft' }).click()
  await expect(page.getByText('Draft cleared.')).toBeVisible()
  await page.reload()
  await expect(title).toHaveValue('')
  await expect(page.getByText('No saved draft')).toBeVisible()
})

test('заблокированное хранилище не подтверждает сохранение', async ({ page }) => {
  await page.addInitScript(() => {
    const getItem = Storage.prototype.getItem
    const setItem = Storage.prototype.setItem
    Storage.prototype.getItem = function(key) {
      if (key === 'form-example-persistence') {
        throw new DOMException('Denied', 'SecurityError')
      }
      return getItem.call(this, key)
    }
    Storage.prototype.setItem = function(key, value) {
      if (key === 'form-example-persistence') {
        throw new DOMException('Denied', 'SecurityError')
      }
      setItem.call(this, key, value)
    }
  })
  await page.goto('/examples/persistence')
  await expect(page.getByText(/Browser storage is unavailable/)).toBeVisible()
  const title = page.getByRole('textbox', { name: 'Title', exact: true })
  await title.fill('Unsaved draft')
  await page.getByRole('button', { name: 'Save Draft', exact: true }).click()
  await expect(title).toHaveValue('Unsaved draft')
  await expect(page.getByText('Draft saved in this browser.')).toHaveCount(0)
})

test('регистрация подтверждает только валидное локальное демо', async ({ page }) => {
  await page.goto('/examples/recipes#registration')
  const registration = page.getByRole('heading', { name: 'Registration Form' }).locator('../..').locator('form')
  const dialogs: string[] = []
  const posts: string[] = []
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message())
    await dialog.dismiss()
  })
  page.on('request', (request) => {
    if (request.method() === 'POST') {
      posts.push(request.url())
    }
  })
  const submit = registration.getByRole('button', { name: 'Create Account', exact: true })
  const password = 'Synthetic-password'
  await registration.getByRole('textbox', { name: 'Full Name' }).fill('Demo account')
  await registration.getByRole('textbox', { name: 'Email' }).fill('example@example.com')
  await registration.locator('input[type="password"]').fill(password)
  await registration.getByRole('checkbox', { name: 'I accept the Terms of Service' }).press('Space')
  await submit.evaluate((button) => {
    if (!(button instanceof HTMLButtonElement)) { throw new Error('Ожидалась кнопка отправки формы') }
    button.click()
    button.click()
  })
  await expect(page.getByText('Demo submission complete.')).toHaveCount(1)
  await expect(registration.getByRole('status')).toHaveText('Demo submission complete.')
  await expect(page.locator('pre').filter({ hasText: password })).toHaveCount(0)
  await registration.getByRole('textbox', { name: 'Full Name' }).fill('a')
  await submit.click()
  await expect(page.getByText('Demo submission complete.')).toHaveCount(0)
  expect(dialogs).toEqual([])
  expect(posts).toEqual([])
})

const showcaseRoutes = [
  { path: '/examples/all-fields', heading: 'All Field Types' },
  { path: '/examples/recipes', heading: 'Form Recipes' },
  { path: '/examples/debug-values', heading: 'Debug Values' },
  { path: '/examples/server-errors', heading: 'Server Error Mapping' },
  { path: '/examples/offline', heading: 'Offline-First Forms' },
  { path: '/examples/persistence', heading: 'Form Persistence' },
]

for (const viewport of [{ width: 390, height: 844 }, { width: 1366, height: 900 }]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`витрина: шесть маршрутов, ${viewport.width}px, ${scheme}`, async ({ page }) => {
      test.setTimeout(60_000)
      await page.setViewportSize(viewport)
      await page.emulateMedia({ colorScheme: scheme })
      for (const { path, heading } of showcaseRoutes) {
        await page.goto(path)
        await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
        await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${scheme}\\b`))
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width)
        await expect(page.getByRole('link', { name: 'Guide', exact: true })).toBeVisible()
        await expect(page.getByRole('link', { name: 'View Source', exact: true })).toBeVisible()
      }
    })
  }
}
