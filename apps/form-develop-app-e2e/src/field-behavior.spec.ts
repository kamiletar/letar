import { expect, test } from '@playwright/test'

test('Отмена замены ключа удаляет черновик', async ({ page }) => {
  await page.goto('/edit-intent-demo')
  const replace = page.getByRole('button', { name: 'Заменить ключ' })
  await replace.click()
  const input = page.getByRole('textbox', { name: 'Новый ключ' })
  await input.fill('temporary-example')
  await page.getByRole('button', { name: 'Оставить текущий' }).click()
  await expect(input).toHaveCount(0)
  await replace.click()
  await expect(input).toHaveValue('')
})

test('Адрес страницы перестаёт следовать заголовку после ручной правки', async ({ page }) => {
  await page.goto('/slug-demo')
  const name = page.locator('[data-field-name="name"]')
  const slug = page.locator('[data-field-name="slug"]')
  await name.fill('Hello World')
  await expect(slug).toHaveValue('hello-world')
  await slug.fill('custom')
  await name.fill('New title')
  await expect(slug).toHaveValue('custom')
})

test('Изображение, шкала и ответ да/нет отправляют выбранные значения', async ({ page }) => {
  await page.goto('/survey-fields-demo')
  await page.getByText('Лофт', { exact: true }).click()
  await page.getByRole('button', { name: 'Выбрать' }).click()
  await expect(page.locator('pre')).toContainText('"style": "loft"')
  await page.getByText('Очень доволен', { exact: true }).click()
  await page.getByRole('button', { name: 'Отправить' }).first().click()
  await expect(page.locator('pre')).toContainText('"experience": 5')
  await page.getByRole('radio', { name: '👍 Да' }).click()
  await page.getByRole('button', { name: 'Отправить' }).last().click()
  await expect(page.locator('pre')).toContainText('"recommend": true')
})

test('В матрице выбор меняет только одну строку', async ({ page }) => {
  await page.goto('/matrix-choice-demo')
  const row = page.getByRole('row', { name: 'Скорость доставки' })
  await row.getByRole('radio').last().click()
  await page.getByRole('button', { name: 'Отправить' }).first().click()
  await expect(page.locator('pre')).toContainText('"speed": "5"')
  await expect(page.locator('pre')).not.toContainText('"quality"')
})

test('При изменении количества пересчитывается стоимость', async ({ page }) => {
  await page.goto('/calculated-demo')
  await page.getByRole('spinbutton', { name: 'Количество' }).first().fill('4')
  await expect(page.getByText(/6\s000 ₽/).first()).toBeVisible()
})

test('Системные значения попадают в отправку без видимых полей', async ({ page }) => {
  await page.goto('/utility-demo')
  await page.getByRole('textbox', { name: 'Имя' }).fill('Анна')
  await page.getByRole('textbox', { name: 'Фамилия' }).fill('Иванова')
  await page.getByRole('textbox', { name: 'Email' }).fill('anna@example.org')
  await expect(page.locator('[data-field-name="utm_source"]')).toBeHidden()
  await page.getByRole('button', { name: 'Отправить' }).click()
  const result = page.locator('code').filter({ hasText: '"utm_source":' })
  await expect(result).toContainText('"utm_source": "demo-page"')
  await expect(result).toContainText('"referralCode": "PARTNER2026"')
})

test('Auto подбирает текстовое поле по схеме', async ({ page }) => {
  await page.goto('/auto-fields-demo')
  const title = page.locator('[data-field-name="title"]').first()
  await title.fill('Заголовок')
  await expect(title).toHaveValue('Заголовок')
})

test('Номер карты группируется по четыре цифры', async ({ page }) => {
  await page.goto('/credit-card-demo')
  const number = page.locator('[name="cardnumber"]').first()
  await number.fill('4242424242424242')
  await expect(number).toHaveValue('4242 4242 4242 4242')
})

test('Подпись можно нарисовать мышью', async ({ page }) => {
  await page.goto('/signature-demo')
  const canvas = page.locator('canvas').first()
  await canvas.scrollIntoViewIfNeeded()
  const point = await canvas.boundingBox()
  if (!point) {
    throw new Error('Нет холста подписи')
  }
  const pixels = () => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL())
  const before = await pixels()
  await page.mouse.move(point.x + 15, point.y + 20)
  await page.mouse.down()
  await page.mouse.move(point.x + 80, point.y + 55, { steps: 12 })
  await page.mouse.up()
  await expect.poll(pixels).not.toBe(before)
})
