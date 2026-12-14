import { expect, test } from '@playwright/test'

for (const locale of ['ru', 'en']) {
  test('Реквизиты: выбор филиала, смена банка и проверка счёта · ' + locale, async ({ page }) => {
    const ru = locale === 'ru'
    await page.setViewportSize({ width: ru ? 320 : 1366, height: 900 })
    await page.goto('/demo/documents?lang=' + locale)
    const group = page.getByRole('group', { name: ru ? 'Платёжные реквизиты' : 'Payment details' })
    const search = group.getByRole('searchbox')
    await search.fill('demo')
    await expect(group.getByRole('button')).toHaveCount(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(ru ? 320 : 1366)
    await search.press('Tab')
    await page.keyboard.press('Enter')
    const field = (key: string) => group.locator('input[name="payment.' + key + '"]')
    await expect(field('bik')).toHaveValue('049925225')
    await expect(field('corrAccount')).toHaveValue('30101810400000000225')
    await field('recipientName').fill('Demo')
    await field('account').fill('40817810700000000001')
    await page.getByRole('button', { name: ru ? 'Проверить реквизиты' : 'Check details', exact: true }).click()
    await expect(page.getByText(ru ? 'Формат и контрольные суммы проверены.' : 'Format and checksums verified.'))
      .toBeVisible()
    await search.fill('30101810600000000226')
    await group.getByRole('button', { name: /South/ }).click()
    await expect(field('bik')).toHaveValue('049926226')
    await expect(field('account')).toHaveAttribute('aria-invalid', 'true')
    await field('bik').fill('049925225')
    await expect(field('account')).not.toHaveAttribute('aria-invalid', 'true')
    await expect(field('corrAccount')).toHaveValue('30101810400000000225')
  })
}

test('Справочник ЦБ — повтор после сбоя, локальный поиск и сохранение ввода', async ({ page }) => {
  let calls = 0
  await page.route('**/api/banks', async (route) => {
    calls++
    expect(route.request().method()).toBe('GET')
    if (calls === 1) {
      await route.fulfill({ status: 503 })
      return
    }
    await route.fulfill({
      json: {
        date: '2026-12-14',
        stale: true,
        banks: [{
          bik: '044525225',
          bankName: 'ПАО Сбербанк',
          branch: 'Москва',
          corrAccount: '30101810400000000225',
        }],
      },
    })
  })
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto('/demo/documents?lang=ru')
  const search = page.getByRole('searchbox')
  await search.fill('north')
  await expect(page.getByRole('button', { name: /North/ })).toBeVisible()
  const recipient = page.locator('input[name="payment.recipientName"]')
  await recipient.fill('Тест')
  const load = page.getByRole('button', { name: 'Загрузить справочник ЦБ' })
  await load.click()
  await expect(page.getByText(/ЦБ недоступен/)).toBeVisible()
  await load.click()
  await expect(page.getByText(/сохранённая копия/)).toBeVisible()
  for (const query of ['МОСКВА', 'сбербанк', '30101810400000000225', '044525225']) {
    await search.fill(query)
    await expect(page.getByRole('button', { name: /ПАО Сбербанк/ })).toBeVisible()
  }
  await page.getByRole('button', { name: /ПАО Сбербанк/ }).click()
  await expect(page.locator('input[name="payment.bik"]')).toHaveValue('044525225')
  await expect(page.locator('input[name="payment.corrAccount"]')).toHaveValue('30101810400000000225')
  await expect(recipient).toHaveValue('Тест')
  expect(calls).toBe(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
