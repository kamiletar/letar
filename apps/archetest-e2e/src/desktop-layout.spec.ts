/// <reference lib="dom" />

import { expect, type Locator, type Page, test } from '@playwright/test'
import { join } from 'node:path'
import { isLocalReportUrl, signInReportFixture, stageGuestReport } from './report-fixture'

const viewports = [[360, 800], [390, 844], [1280, 900], [1440, 900], [1920, 1080], [2560, 1440]] as const

test.use({ trace: 'off', screenshot: 'off', video: 'off' })

async function fitsScreen(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
}

async function unobstructed(target: Locator) {
  await target.scrollIntoViewIfNeeded()
  await expect.poll(() =>
    target.evaluate((element) => {
      const { left, top, width, height } = element.getBoundingClientRect()
      return element.contains(document.elementFromPoint(left + width / 2, top + height / 2))
    })
  ).toBe(true)
}

async function checkChartSwitch(page: Page, locale: 'ru' | 'en') {
  const charts = page.locator('[data-report-charts]')
  await expect(charts).toBeVisible()
  const radar = charts.locator('#quiz-result-radar')
  const triads = charts.getByRole('button', { name: locale === 'ru' ? 'Триады' : 'Triads', exact: true })
  await expect(radar.locator('.recharts-wrapper')).toHaveCount(1)
  await expect(radar.locator('[data-radar-scale][role="button"]')).toHaveCount(27)
  await triads.click()
  await expect(triads).toHaveAttribute('aria-pressed', 'true')
  await expect(radar).toBeHidden()
  await expect(charts.locator('#report-hexagram + div svg[role="img"]')).toBeVisible()
  await fitsScreen(page)
  await charts.getByRole('button', { name: locale === 'ru' ? 'Радар' : 'Radar', exact: true }).click()
  await expect(radar).toBeVisible()
  await expect(charts.locator('#report-hexagram')).toBeHidden()
}

async function checkReport(page: Page, width: number, locale: 'ru' | 'en') {
  const overview = page.locator('.synthesis-overview')
  await overview.locator('a[href="#quiz-result-radar"]').press('Enter')
  const radar = page.locator('#quiz-result-radar')
  await expect(radar).toBeFocused()
  await expect(radar).toBeInViewport()
  await checkChartSwitch(page, locale)
  const tabs = page.getByRole('navigation', { name: locale === 'ru' ? 'Разделы профиля' : 'Profile sections' })
  // В dev нижний левый угол занимает кнопка Next.js.
  await tabs.getByRole('link', { name: locale === 'ru' ? 'Портрет' : 'Portrait', exact: true }).press('Enter')
  await expect(radar).toBeHidden()
  await overview.locator('a[href="#full-report"]').click()
  await expect(page.locator('#full-report')).toBeVisible()
  const firstScale = page.locator('[data-profile-scale]').first()
  await expect(firstScale).toBeVisible()
  const nav = page.getByRole('navigation', { name: locale === 'ru' ? 'Разделы результата' : 'Result sections' })
  const link = nav.locator('a[href="#report-triads"]')
  await unobstructed(link)
  await link.press('Enter')
  await expect(page.locator('#report-triads')).toBeFocused()
  await expect(link).toHaveAttribute('aria-current', 'location')
  await fitsScreen(page)

  const cards = page.locator('[data-profile-section="triads"] [data-profile-scale]')
  const [first, second] = await Promise.all([cards.nth(0).boundingBox(), cards.nth(1).boundingBox()])
  if (width >= 1920) {
    expect(first!.y).toBeCloseTo(second!.y, 0)
    expect(second!.x).toBeGreaterThan(first!.x + first!.width - 1)
    const sidebar = await nav.boundingBox()
    expect(sidebar!.x + sidebar!.width).toBeLessThan(first!.x)
  }
  if (width <= 390) {
    expect(second!.y).toBeGreaterThan(first!.y)
    expect(first!.x).toBeCloseTo(second!.x, 0)
  }
}

for (const locale of ['ru', 'en'] as const) {
  test(`AT-206 ${locale}: ссылка открывает скрытый радар примера и возвращает фокус`, async ({ page, baseURL }) => {
    test.skip(!isLocalReportUrl(baseURL), 'Проверка использует только локальный сервер')
    await page.setViewportSize({ width: 390, height: 820 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/' + locale + '/example')
    await page.getByRole('button', { name: locale === 'ru' ? 'Только необходимые' : 'Necessary only', exact: true })
      .click()
    const radar = page.locator('#quiz-result-radar')
    await checkChartSwitch(page, locale)
    for (const link of [page.locator('.hz-panorama a[href="#quiz-result-radar"]'), page.locator('.result-axis-link')]) {
      await page.locator('[data-report-charts] button[aria-controls="report-hexagram"]').click()
      await expect(radar).toBeHidden()
      await link.click()
      await expect(radar).toBeFocused()
      await expect(radar).toBeInViewport()
      await expect(page).toHaveURL(/#quiz-result-radar$/)
    }
    await page.setViewportSize({ width: 768, height: 950 })
    const selected = radar.locator('[data-radar-scale][tabindex="0"]')
    await selected.focus()
    for (const code of ['INA', 'HYI', 'ASD']) {
      await page.keyboard.press('ArrowRight')
      await expect(selected).toHaveAttribute('data-radar-scale', code)
      await expect(selected).toBeFocused()
      await expect(radar.locator('#result-scale')).toHaveValue(code)
    }
    await expect.poll(() =>
      radar.locator('text[data-radar-scale]').evaluateAll((labels) =>
        labels.filter((label) => {
          const chart = label.closest('svg')!.getBoundingClientRect()
          const rect = label.getBoundingClientRect()
          return rect.left < chart.left || rect.right > chart.right
        }).map((label) => label.getAttribute('data-radar-scale'))
      )
    ).toEqual([])
    await fitsScreen(page)
    await page.setViewportSize({ width: 320, height: 820 })
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    await radar.locator('#result-scale').selectOption('OBC')
    await fitsScreen(page)
    await page.locator('[data-report-charts] button[aria-controls="report-hexagram"]').click()
    await expect(radar).toBeHidden()
    await fitsScreen(page)
  })
}

for (const [index, [width, height]] of viewports.entries()) {
  for (const locale of ['ru', 'en'] as const) {
    const originPath = '/' + locale
    const colorScheme = (index % 2 === 0) === (locale === 'ru') ? 'dark' : 'light'

    test(
      `AT-103 ${locale} ${width} ${colorScheme}: лендинг, гостевой отчёт и профиль`,
      async ({ page, baseURL }, info) => {
        test.skip(!isLocalReportUrl(baseURL), 'Проверка использует только локальный сервер')
        test.skip(!process.env['DEV_SESSION_TOKEN'], 'Нужна синтетическая сессия отчёта')
        test.setTimeout(90_000)
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
        await page.setViewportSize({ width, height })
        await page.goto(originPath)
        const home = page.locator('#archetest-landing')
        await expect(home.getByRole('heading', { level: 1 })).toBeVisible()
        await expect(page.locator('html')).toHaveAttribute('lang', locale)
        await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
        await page.getByRole('button', { name: locale === 'ru' ? 'Только необходимые' : 'Necessary only', exact: true })
          .click()
        await fitsScreen(page)
        await unobstructed(home.locator('a[href$="/test"]'))

        await stageGuestReport(page, locale)
        await page.goto(`${originPath}/test#quiz-results`)
        await expect(page.locator('#quiz-results')).toBeVisible()
        await checkReport(page, width, locale)

        await signInReportFixture(page, baseURL)
        await page.goto(`${originPath}/profile`)
        await expect(page.locator('#profile-summary')).toBeVisible()
        await checkReport(page, width, locale)
        if (process.env['ARCHETEST_REPORT_SCREENSHOT_DIR']) {
          await page.screenshot({
            path: join(
              process.env['ARCHETEST_REPORT_SCREENSHOT_DIR'],
              `archetest-at103-${info.project.name}-${locale}-${width}.png`,
            ),
          })
        }
      },
    )
  }
}
