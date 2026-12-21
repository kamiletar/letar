/// <reference lib="dom" />

import { expect, type Locator, test } from '@playwright/test'
import { isLocalReportUrl } from './report-fixture'

async function expectSingleRow(header: Locator, width: number) {
  const controls = header.getByRole('link').or(header.getByRole('button'))
  const boxes = await controls.evaluateAll((elements) =>
    elements.map((element) => {
      const { left, right, top, height } = element.getBoundingClientRect()
      return { left, right, center: top + height / 2 }
    })
  )
  for (const [index, box] of boxes.entries()) {
    expect(box.center).toBeCloseTo(boxes[0].center, 0)
    // Для соседних RU и EN без зазора Firefox округляет общую границу в разные стороны.
    expect(box.left).toBeGreaterThanOrEqual((boxes[index - 1]?.right ?? 0) - 0.01)
    expect(box.right).toBeLessThanOrEqual(width)
  }
}

for (const locale of ['ru', 'en'] as const) {
  test(`AT-255 ${locale}: шапка после входа с длинным именем и заявками остаётся в одну строку`, async ({ page, baseURL }) => {
    test.skip(!isLocalReportUrl(baseURL), 'Проверка использует только локальный сервер')
    const user = { id: 'header-fixture', name: 'Александра Архетестова-ДлинноеИмя' }
    await page.route(
      '**/api/auth/get-session**',
      (route) => route.fulfill({ json: { user, session: { id: 'header-session', userId: user.id } } }),
    )
    await page.route('**/api/contacts/notifications', (route) => route.fulfill({ json: { count: 123456 } }))
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(locale === 'ru' ? '/guide' : '/en/guide')
    const header = page.getByRole('banner')
    const profile = header.getByRole('button', { name: user.name })
    await expect(header.getByRole('link', { name: /123456/ })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)

    for (const width of [1280, 1366, 1536, 1677, 1920]) {
      await test.step(`${width} px`, async () => {
        await page.setViewportSize({ width, height: 900 })
        await expect(header.getByRole('link')).toHaveCount(7)
        await expect(header.getByRole('button')).toHaveCount(6)
        await expect(profile).toBeVisible()
        await expectSingleRow(header, width)
      })
    }

    const menu = header.getByRole('button', { name: locale === 'ru' ? 'Меню' : 'Menu' })
    for (const width of [1279, 320]) {
      await page.setViewportSize({ width, height: 800 })
      await expect(menu).toBeVisible()
      await expectSingleRow(header, width)
    }

    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    for (const width of [320, 1677]) {
      await page.setViewportSize({ width, height: 800 })
      await expect(menu).toBeVisible()
      await expectSingleRow(header, width)
    }
  })
}
