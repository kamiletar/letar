/// <reference lib="dom" />

import { expect, test } from '@playwright/test'
import { join } from 'node:path'
import { isLocalReportUrl, stageGuestReport } from './report-fixture'

const cases = [
  {
    locale: 'ru',
    width: 320,
    group: 'Раздел радара',
    all: 'Все шкалы',
    character: 'Характер',
    neurodivergence: 'Нейроотличия',
    states: 'Состояния',
    radar: 'Радар',
    triads: 'Триады',
    noData: 'Нет данных',
    noSectionData: 'По этому разделу пока нет данных.',
    consent: 'Только необходимые',
  },
  {
    locale: 'en',
    width: 1440,
    group: 'Radar section',
    all: 'All scales',
    character: 'Character',
    neurodivergence: 'Neurodivergence',
    states: 'Mood states',
    radar: 'Radar',
    triads: 'Triads',
    noData: 'No data',
    noSectionData: 'There is no data for this section yet.',
    consent: 'Necessary only',
  },
] as const

for (const copy of cases) {
  test(
    `AT-233 ${copy.locale} ${copy.width}: фильтр радара и расшифровка осей`,
    async ({ page, baseURL, browserName }, info) => {
      test.skip(!isLocalReportUrl(baseURL), 'Проверка использует только локальный сервер')
      const geometryWarnings: string[] = []
      page.on('console', (message) => {
        const text = message.text()
        if (text.includes('of chart should be greater than 0')) { geometryWarnings.push(text) }
      })
      await page.setViewportSize({ width: copy.width, height: 850 })
      await page.emulateMedia({ colorScheme: copy.locale === 'ru' ? 'dark' : 'light', reducedMotion: 'reduce' })
      await page.goto('/' + copy.locale)
      await page.getByRole('button', { name: copy.consent, exact: true }).click()
      await stageGuestReport(page, copy.locale)
      await page.goto(`/${copy.locale}/test#quiz-result-radar`)

      const charts = page.locator('[data-report-charts]')
      const radar = charts.getByRole('region', { name: copy.radar })
      const filter = radar.getByRole('group', { name: copy.group })
      const all = filter.getByRole('button', { name: copy.all, exact: true })
      const character = filter.getByRole('button', { name: copy.character, exact: true })
      const neurodivergence = filter.getByRole('button', { name: copy.neurodivergence, exact: true })
      const axes = radar.locator('text[data-radar-scale]')
      const reading = radar.locator('[data-result-reading]')
      const scale = reading.getByRole('combobox')
      async function capture(section: 'character' | 'states-empty' | 'states-measured') {
        const directory = process.env['ARCHETEST_RADAR_SCREENSHOT_DIR']
        if (!directory) { return }
        await radar.screenshot({
          path: join(directory, `radar-v2-${copy.locale}-${info.project.name}-${section}.png`),
          style: 'nextjs-portal { display: none }',
        })
      }
      await expect(all).toHaveAttribute('aria-pressed', 'true')
      await expect(axes).toHaveCount(30)

      await character.click()
      await expect(character).toHaveAttribute('aria-pressed', 'true')
      await expect(radar.locator('text[data-radar-scale="PAR"]')).toHaveCount(1)
      await expect(radar.locator('text[data-radar-scale="INA"]')).toHaveCount(0)
      await capture('character')
      await character.focus()
      await page.keyboard.press('Tab')
      await expect(neurodivergence).toBeFocused()
      await page.keyboard.press('Space')
      await expect(neurodivergence).toHaveAttribute('aria-pressed', 'true')
      await expect(axes).toHaveCount(3)
      await expect(scale).toHaveValue('INA')
      await expect(reading.locator('.hz-score')).toHaveText('0%')
      const zero = radar.locator('text[data-radar-scale="INA"]')
      await zero.press('ArrowRight')
      await expect(radar.locator('text[data-radar-scale="HYI"]')).toBeFocused()
      await expect(scale).toHaveValue('HYI')
      await expect(reading.locator('.hz-score')).toHaveText(copy.noData)

      const view = charts.locator('.result-chart-head')
      await view.getByRole('button', { name: copy.triads, exact: true }).click()
      await expect(radar).toBeHidden()
      await expect(charts.locator('#report-hexagram + div svg[role="img"]')).toBeVisible()
      await view.getByRole('button', { name: copy.radar, exact: true }).click()
      await expect(neurodivergence).toHaveAttribute('aria-pressed', 'true')
      await expect(scale).toHaveValue('HYI')

      await filter.getByRole('button', { name: copy.states }).click()
      await expect(radar.getByText(copy.noSectionData, { exact: true })).toBeVisible()
      await expect(axes).toHaveCount(0)
      await expect(radar.locator('.result-state-track, .result-series')).toHaveCount(0)
      await expect(scale).toHaveCount(0)
      const stateButtons = radar.locator('button[data-state-scale]')
      await expect(stateButtons).toHaveCount(2)
      const pendulum = radar.locator('button[data-state-scale="BAR"]')
      const philosopher = radar.locator('button[data-state-scale="DPR"]')
      await expect(pendulum).toHaveAttribute('aria-pressed', 'true')
      await pendulum.focus()
      await page.keyboard.press('Tab')
      // В WebKit при стандартной настройке Tab пропускает ссылки между кнопками.
      const chapter = radar.locator('a[href="#reading-energy"]')
      await expect(chapter).toBeVisible()
      if (browserName !== 'webkit') {
        await expect(chapter).toBeFocused()
        await page.keyboard.press('Tab')
      }
      await expect(philosopher).toBeFocused()
      await page.keyboard.press('Space')
      await expect(philosopher).toHaveAttribute('aria-pressed', 'true')
      await expect(philosopher).toBeFocused()
      const description = radar.locator('.result-state-scale')
        .filter({ has: page.locator('button[data-state-scale="DPR"]') }).locator('.hz-copy')
      await expect(description).toBeVisible()
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
        .toBeLessThanOrEqual(1)
      await capture('states-empty')
      await all.click()
      await expect(axes).toHaveCount(30)

      // Для ссылки на черту нужен профиль с достаточным покрытием хотя бы одной шкалы характера.
      await page.goto(`/${copy.locale}/example#quiz-result-radar`)
      await expect(all).toHaveAttribute('aria-pressed', 'true')
      const storyScale = await scale.inputValue()
      await filter.getByRole('button', { name: copy.states }).click()
      await expect(radar.locator('.result-state-track')).toHaveCount(2)
      await expect(radar.getByText('23%', { exact: true })).toBeVisible()
      await expect(radar.getByText('13%', { exact: true })).toBeVisible()
      await capture('states-measured')
      await neurodivergence.click()
      await expect(scale).not.toHaveValue(storyScale)
      await page.locator('.result-axis-link').click()
      await expect(all).toHaveAttribute('aria-pressed', 'true')
      await expect(axes).toHaveCount(30)
      await expect(scale).toHaveValue(storyScale)
      expect(geometryWarnings).toEqual([])
    },
  )
}
