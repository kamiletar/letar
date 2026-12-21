/// <reference lib="dom" />

import { expect, type Page, type TestInfo } from '@playwright/test'
import { ILIA, MIRA, test } from './instruction-fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off', reducedMotion: 'reduce', actionTimeout: 10000 })
test.setTimeout(90000)

const copy = {
  ru: {
    cookies: 'Только необходимые',
    compare: 'Сравнить профили',
    report: 'Как нам вместе · Вы и ',
    topics: 'Тема разбора',
    topicNames: ['Общение', 'Работа', 'Семья', 'Быт', 'В паре'],
    questions: /Перейти к вопросам|Продолжить основной тест/,
    you: 'Вы',
    chart: /Проверить на графике/,
    back: /Вернуться к примеру/,
    values: 'Все значения',
    noData: 'Нет данных',
    details: ['Если просят остановиться', 'Сейчас или позже', 'Если ответа пока нет'],
  },
  en: {
    cookies: 'Necessary only',
    compare: 'Compare profiles',
    report: 'Better together · You and ',
    topics: 'Report topic',
    topicNames: ['Communication', 'Work', 'Family', 'Home', 'Partners'],
    questions: /Start questions|Continue the main test/,
    you: 'You',
    chart: /Check the chart/,
    back: /Back to the example/,
    values: 'All values',
    noData: 'No data',
    details: ['When asked to stop', 'Now or later', 'Still waiting for an answer'],
  },
} as const

type Locale = keyof typeof copy

async function openComparison(page: Page, locale: Locale, name: string) {
  const ui = copy[locale]
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/' + locale + '/together')
  const row = page.getByRole('button', { name: name + ' ' + ui.compare, exact: true })
  await expect(row).toBeVisible({ timeout: 20000 })
  const cookies = page.getByRole('button', { name: ui.cookies, exact: true })
  await cookies.click()
  await expect(cookies).toHaveCount(0)
  await row.press('Enter')
  await expect(page.getByRole('heading', { name: ui.report + name, exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: ui.questions })).toHaveCount(0)
  await expect(page.getByRole('link', { name: ui.questions })).toHaveCount(0)
}

async function visitTopics(page: Page, locale: Locale) {
  const { topics, topicNames } = copy[locale]
  const group = page.getByRole('group', { name: topics, exact: true })
  await expect(group.getByRole('button')).toHaveCount(5)
  for (const name of topicNames) {
    const topic = group.getByRole('button', { name, exact: true })
    await topic.click()
    await expect(topic).toHaveAttribute('aria-pressed', 'true')
    await expect(group.getByRole('button', { pressed: true })).toHaveCount(1)
    await expect(page.locator('#words')).toBeVisible()
  }
}

async function checkGuides(page: Page, locale: Locale, name: string) {
  const ui = copy[locale]
  for (const [i, [id, code]] of [['pause', 'AVD'], ['focus', 'SZD'], ['care', 'FAI']].entries()) {
    const summary = page.locator('#guide-' + id)
    const guide = page.locator('details').filter({ has: summary })
    await summary.press('Enter')
    await expect(guide).toHaveJSProperty('open', true)
    await expect(guide.getByRole('heading', { name: ui.you, exact: true })).toBeVisible()
    await expect(guide.getByRole('heading', { name, exact: true })).toBeVisible()
    const detail = guide.locator('details > summary').filter({ hasText: ui.details[i] })
    await detail.press('Enter')
    await expect(detail.locator('..').locator('p')).toBeVisible()

    const axes = guide.getByRole('button', { name: ui.chart })
    await expect(axes).toContainText(code)
    await axes.press('Enter')
    const charts = page.locator('#charts')
    await expect(charts).toBeFocused()
    await expect(charts.locator(`[data-axis="${code}"][aria-pressed="true"]:visible`)).toBeVisible()
    if (id === 'care') {
      const values = charts.locator('summary:visible').filter({ hasText: ui.values })
      await values.press('Enter')
      const missing = charts.getByRole('row', { name: /^KAN\s/ }).getByRole('cell', { name: ui.noData })
      await expect(missing).toHaveCount(2)
    }
    await charts.getByRole('button', { name: ui.back }).press('Enter')
    await expect(summary).toBeFocused()
    await expect(guide).toHaveJSProperty('open', true)
    await expect(detail.locator('..').locator('p')).toBeVisible()
  }
}

async function checkLayout(page: Page, locale: Locale, testInfo: TestInfo) {
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme })
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`))
    for (const width of [320, 390, 768, 1320]) {
      await page.setViewportSize({ width, height: 844 })
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      expect.soft(
        await page.locator('html').evaluate((html) => html.scrollWidth),
        `${locale}, ${theme}, ${width} px без горизонтального переполнения`,
      ).toBe(width)
      if ((theme === 'dark' && width === 320) || (theme === 'light' && width === 1320)) {
        await page.locator('#guide-care').evaluate((el) => el.scrollIntoView({ block: 'start' }))
        await page.screenshot({ path: testInfo.outputPath(`${locale}-${theme}-${width}.png`) })
      }
    }
  }
}

test('AT-187: действующая пара открывает советы RU/EN и теряет доступ после отзыва', async ({ pair }, testInfo) => {
  const { ilia, mira } = pair

  await test.step('Оба участника открывают сравнение из контактов', async () => {
    await Promise.all([openComparison(ilia, 'ru', MIRA), openComparison(mira, 'en', ILIA)])
  })

  for (
    const { page, locale, name } of [
      { page: ilia, locale: 'ru', name: MIRA },
      { page: mira, locale: 'en', name: ILIA },
    ] as const
  ) {
    await test.step(`${locale}: темы, ситуации, графики и ширины`, async () => {
      await visitTopics(page, locale)
      await checkGuides(page, locale, name)
      await checkLayout(page, locale, testInfo)
    })
  }

  await test.step('Удаление контакта закрывает сравнение для обоих', async () => {
    await ilia.getByRole('button', { name: 'Действия · ' + MIRA, exact: true }).click()
    await ilia.getByRole('button', { name: 'Удалить контакт', exact: true }).click()
    await ilia.getByRole('button', { name: 'Удалить для обоих', exact: true }).click()
    await expect(ilia.getByRole('heading', { name: 'Контакты', exact: true })).toBeVisible()
    await expect(ilia.locator('.pair-report')).toHaveCount(0)
    await mira.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(mira.getByText(/^Access ended/)).toBeVisible()
    await expect(mira.locator('.pair-report')).toHaveCount(0)
  })
})
