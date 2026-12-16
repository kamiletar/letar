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

async function checkReport(page: Page, width: number, locale: 'ru' | 'en') {
  const charts = page.locator('[data-report-charts]')
  await expect(charts).toBeVisible()
  await expect(charts.locator('#quiz-result-radar .recharts-wrapper')).toHaveCount(1)
  await expect(charts.locator('#report-hexagram + div svg[role="img"]')).toHaveCount(1)
  const firstScale = page.locator('[data-profile-scale]').first()
  await expect(firstScale).toBeVisible()
  const [chartsRect, scaleRect] = await Promise.all([charts.boundingBox(), firstScale.boundingBox()])
  expect(chartsRect!.y + chartsRect!.height).toBeLessThan(scaleRect!.y)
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
        await fitsScreen(page)
        await unobstructed(home.locator('a[href$="/test"]'))

        await stageGuestReport(page, locale)
        await page.goto(`${originPath}/test#quiz-results`)
        await expect(page.locator('#quiz-results')).toBeVisible()
        const nav = page.getByRole('navigation', { name: locale === 'ru' ? 'Разделы результата' : 'Result sections' })
        if (width <= 390) {
          await nav.locator('a[href="#quiz-result-radar"]').press('Enter')
          await expect(page.locator('#quiz-result-radar')).toBeFocused()
        }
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
