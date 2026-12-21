/// <reference lib="dom" />

import { expect, type Locator, test } from '@playwright/test'
import { isLocalReportUrl, stageGuestReport } from './report-fixture'

async function expectSingleRow(header: Locator, width: number) {
  const controls = header.getByRole('link').or(header.getByRole('button')).or(header.getByRole('radio'))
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
    const profile = header.getByRole('button', { name: new RegExp(user.name) })
    const contacts = /123456/
    const contactsHref = (locale === 'ru' ? '' : '/en') + '/together#contacts'
    await expect(profile).toHaveAccessibleName(contacts)
    await expect(header.getByRole('link', { name: contacts })).toHaveCount(0)
    await page.evaluate(() => document.fonts.ready)

    await profile.focus()
    await page.keyboard.press('Enter')
    const account = page.getByRole('menu')
    await expect(account.getByRole('menuitem', { name: contacts })).toHaveAttribute('href', contactsHref)
    await page.keyboard.press('Escape')
    await expect(profile).toBeFocused()

    for (const width of [1280, 1366, 1536, 1677, 1920]) {
      await test.step(`${width} px`, async () => {
        await page.setViewportSize({ width, height: 900 })
        await expect(header.getByRole('link')).toHaveCount(6)
        await expect(header.getByRole('button')).toHaveCount(5)
        await expect(header.getByRole('radio')).toHaveCount(3)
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

    await expect(menu).toHaveAccessibleDescription(contacts)
    await menu.focus()
    await page.keyboard.press('Enter')
    const drawer = page.getByRole('dialog')
    await expect(drawer.getByRole('navigation').getByRole('link', { name: contacts })).toHaveCount(0)
    await expect(drawer.getByRole('link', { name: contacts })).toHaveAttribute('href', contactsHref)
    await page.keyboard.press('Escape')

    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    for (const width of [320, 1677]) {
      await page.setViewportSize({ width, height: 800 })
      await expect(menu).toBeVisible()
      await expectSingleRow(header, width)
    }
  })

  test(`AT-260 ${locale}: ручная и системная тема на обложке, в меню и в Синтезе`, async ({ page, baseURL }) => {
    test.skip(!isLocalReportUrl(baseURL), 'Синтетический результат только на локальном сервере')
    test.setTimeout(65000)
    const ru = locale === 'ru'
    const prefix = ru ? '' : '/en'
    const paper = 'rgb(250, 245, 235)'
    const sky = 'rgb(10, 18, 36)'
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(prefix + '/')
    const header = page.getByRole('banner')
    const cover = page.locator('.hz-panorama')
    const auto = header.getByRole('radio', { name: ru ? 'Авто' : 'Auto' })
    await expect(cover).toHaveCSS('background-color', paper)
    await expect(auto).toBeChecked()
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(cover).toHaveCSS('background-color', sky)
    await auto.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(cover).toHaveCSS('background-color', paper)
    await page.reload()
    await expect(header).toHaveCSS('background-color', paper)
    await page.setViewportSize({ width: 320, height: 740 })
    const toggle = header.getByRole('button', { name: ru ? 'Включить тёмную тему' : 'Switch to dark theme' })
    await toggle.click()
    await expect(cover).toHaveCSS('background-color', sky)
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(header).toHaveCSS('background-color', sky)
    await header.getByRole('button', { name: ru ? 'Меню' : 'Menu' }).click()
    const drawer = page.getByRole('dialog')
    await drawer.getByRole('radio', { name: ru ? 'Авто' : 'Auto' }).check()
    await page.keyboard.press('Escape')
    await expect(header).toHaveCSS('background-color', paper)
    await stageGuestReport(page, locale)
    await page.goto(prefix + '/test#quiz-results')
    const nav = page.locator('.synthesis-nav')
    await expect(nav).toBeVisible({ timeout: 15000 })
    const current = page.locator('.synthesis > [data-reading-panel]:visible')
    await expect(current).toHaveCSS('background-color', paper)
    await expect(nav).toHaveCSS('background-color', 'rgb(241, 234, 223)')
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(current).toHaveCSS('background-color', sky)
    await expect(nav).toHaveCSS('background-color', 'rgb(21, 34, 59)')
    await expect(nav.locator('a[aria-current="page"]')).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })
}
