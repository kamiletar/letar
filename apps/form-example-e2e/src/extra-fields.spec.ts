import { expect, test } from '@playwright/test'

test('PlainText отправляет две строфы с переносами и сохраняет историю после отправки', async ({ page }) => {
  await page.goto('/examples/plain-text')
  const editor = page.getByRole('textbox', { name: 'Текст', exact: true })
  const undo = page.getByRole('button', { name: 'Отменить', exact: true })
  const redo = page.getByRole('button', { name: 'Повторить', exact: true })
  const save = page.getByRole('button', { name: 'Сохранить', exact: true })
  const saved = page.getByLabel('Сохранённый текст', { exact: true })
  const pasted = 'Вечер у реки\nСтихает шум\n\nЗажглись огни\nПора домой'
  const suffix = ' до темноты'
  const revised = pasted + suffix

  await editor.press('ControlOrMeta+a')
  await editor.evaluate((element, text) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', text)
    clipboardData.setData('text/html', '<strong>Разметка буфера</strong>')
    // Передаём данные события без разрешений на системный буфер обмена.
    const paste = new Event('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(paste, 'clipboardData', { value: clipboardData })
    element.dispatchEvent(paste)
  }, pasted)
  await expect(editor).toContainText('Вечер у реки')
  await expect(editor).toContainText('Пора домой')
  await expect(editor).not.toContainText('Разметка буфера')

  await page.keyboard.insertText(suffix)
  await expect(editor).toContainText('Пора домой' + suffix)
  await undo.click()
  await expect(editor).toContainText('Пора домой')
  await expect(editor).not.toContainText(suffix.trim())
  await redo.click()
  await expect(editor).toContainText('Пора домой' + suffix)
  await save.click()
  await expect(saved).toBeVisible()
  // Сравниваем исходные символы, чтобы схлопывание пробелов не скрыло пропавший перенос.
  await expect.poll(() => saved.textContent()).toBe(revised)

  await expect(undo).toBeEnabled()
  await undo.click()
  await expect(editor).not.toContainText(suffix.trim())
  await expect.poll(() => saved.textContent()).toBe(revised)
})

type Product = { product: string; category: string; price: number; stock: number }
type ProductsSubmission = { products: Product[] }

test('DataGrid после сортировки сохраняет подтверждённую правку только у выбранного товара', async ({ page }) => {
  await page.goto('/examples/data-grid')
  const table = page.getByRole('table')
  const save = page.getByRole('button', { name: 'Save Changes', exact: true })
  const output = page.locator('code').filter({ hasText: '"products"' })
  const readSubmission = async () => JSON.parse(await output.textContent() ?? '{}') as ProductsSubmission
  const sort = table.getByRole('columnheader', { name: /^Product(?:\s|$)/ })
  const firstProduct = table.locator('tbody').getByRole('row').first().getByRole('cell', { name: /^Product \d+$/ })
  await expect(firstProduct).toBeVisible()
  const originalFirst = (await firstProduct.innerText()).trim()

  await sort.click()
  await expect(sort).toContainText('↑')
  await sort.click()
  await expect(sort).toContainText('↓')
  await expect(firstProduct).not.toHaveText(originalFirst)
  const product = (await firstProduct.innerText()).trim()
  const row = table.getByRole('row').filter({ has: page.getByRole('cell', { name: product, exact: true }) })
  const stockColumn = (await table.getByRole('columnheader').allTextContents()).findIndex((label) =>
    label.trim() === 'Stock'
  )
  expect(stockColumn).toBeGreaterThanOrEqual(0)
  const stock = row.getByRole('cell').nth(stockColumn)
  const originalStock = Number((await stock.innerText()).trim())
  await save.click()
  await expect(output).toBeVisible()
  const before = await readSubmission()
  expect(before.products.find((item) => item.product === product)?.stock).toBe(originalStock)

  await stock.getByText(String(originalStock), { exact: true }).click()
  const input = stock.locator('input')
  await input.fill(String(originalStock + 101))
  await input.press('Escape')
  await expect(input).toHaveCount(0)
  await expect(stock).toHaveText(String(originalStock))

  const newStock = originalStock + 202
  await stock.getByText(String(originalStock), { exact: true }).click()
  await input.fill(String(newStock))
  await input.press('Enter')
  await expect(input).toHaveCount(0)
  await expect(stock).toHaveText(String(newStock))

  await save.click()
  await expect.poll(readSubmission).toEqual({
    products: before.products.map((item) => item.product === product ? { ...item, stock: newStock } : item),
  })
})
