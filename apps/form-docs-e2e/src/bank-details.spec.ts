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
