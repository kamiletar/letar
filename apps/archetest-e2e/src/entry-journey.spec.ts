/// <reference lib="dom" />

import { clickWithHydrationRetry } from '@letar/e2e-testing'
import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { isLocalReportUrl, signInReportFixture, stageGuestReport } from './report-fixture'

type Copy = typeof import('../../archetest/messages/en.json')
type Pending = { seed: number; answers: { questionId: string; selectedOption: number }[]; skipped: string[] }

const loadCopy = (locale: 'ru' | 'en') =>
  JSON.parse(readFileSync(resolve(__dirname, '../../archetest/messages', `${locale}.json`), 'utf8')) as Copy

async function answerAndFinish(page: Page, locale: 'ru' | 'en', copy: Copy) {
  await page.goto('/' + locale)
  const entry = page.locator('#archetest-landing').getByRole('link', { name: copy.home.action.start, exact: true })
  const example = page.locator('#archetest-landing').getByRole('link', { name: copy.home.explore, exact: true })
  await clickWithHydrationRetry(example, {
    locator: page.getByRole('heading', { name: copy.example.title }),
    state: 'visible',
  })
  await expect(page.getByRole('heading', { name: copy.quiz.portionSummary.practice })).toBeVisible()
  await expect(page.locator('article img, details img')).toHaveCount(0)
  await page.goBack()
  await clickWithHydrationRetry(entry, {
    locator: page.getByRole('heading', { name: copy.quiz.intro.testTitle }),
    state: 'visible',
  })
  const start = page.getByRole('button', { name: copy.quiz.start, exact: true })
  await expect(start).toBeDisabled()
  await clickWithHydrationRetry(page.getByTestId('disclaimer-consent-checkbox'), { locator: start, state: 'enabled' })
  await start.click()
  await page.getByRole('button', { name: copy.quiz.guidance.continue, exact: true }).click()
  await page.getByRole('button', { name: copy.moodCheckIn.skip, exact: true }).click()
  const option = page.getByTestId('quiz-option').first()
  await option.click()
  const number = page.getByTestId('quiz-question-number')
  const total = Number((await number.innerText()).match(/\d+$/)?.[0])
  expect(total).toBeGreaterThan(3)
  await expect(number).toHaveText(copy.quiz.progress.replace('{current}', '2').replace('{total}', String(total)))
  const scenario = await page.getByTestId('quiz-scenario').innerText()
  await page.reload()
  await expect(page.getByTestId('quiz-scenario')).toHaveText(scenario)
  await expect(page.locator('html')).toHaveAttribute('lang', locale)
  await page.getByRole('switch', { name: copy.quiz.autoAdvance }).press('Space')
  await page.getByRole('button', { name: copy.quiz.prev, exact: true }).press('Enter')
  await expect(option).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: copy.quiz.next, exact: true }).press('Enter')
  await page.getByTestId('quiz-skip').click()
  await expect(page.getByTestId('quiz-skip')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: copy.quiz.next, exact: true }).press('Enter')
  await expect(number).toHaveText(copy.quiz.progress.replace('{current}', '3').replace('{total}', String(total)))
  for (let i = 3; i < total; i++) {
    await page.getByRole('button', { name: copy.quiz.deferQuestion, exact: true }).click()
  }
  await page.getByTestId('quiz-option').nth(1).click()
  const draftAnswers = await page.evaluate(() => {
    const draft = JSON.parse(localStorage.getItem('archetest_quiz_draft_v1:full:guest') ?? 'null') as {
      answers: [string, number][]
    }
    return draft.answers.map(([questionId, selectedOption]) => ({ questionId, selectedOption }))
  })
  await page.getByRole('button', { name: copy.quiz.finish, exact: true }).click()
  await page.getByRole('dialog', { name: copy.quiz.portionReview.title })
    .getByRole('button', { name: copy.quiz.portionReview.finish, exact: true }).click()
  await expect(page.getByRole('region', { name: copy.quiz.portionSummary.title })).toBeVisible()
  const pending = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem('quiz_pending:guest') ?? 'null') as Pending | null
  )
  expect(draftAnswers).toHaveLength(2)
  expect(pending?.answers).toEqual(draftAnswers)
  expect(pending?.skipped).toHaveLength(total - 2)
  return pending!
}

test.use({ trace: 'off', screenshot: 'off', video: 'off' })

test.beforeEach(async ({ baseURL, page }) => {
  test.skip(!isLocalReportUrl(baseURL), 'Проверка использует только локальный сервер')
  // Здесь вход подменяет локальная сессия. Не даём автоматическому OIDC-редиректу
  // перебить возврат на экран результата. Сам обмен OIDC проверяем отдельно.
  await page.route(
    (url) => url.pathname === '/sign-in' && url.searchParams.has('callbackURL'),
    (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Test sign in</title>' }),
  )
  await page.route('**/api/consent', (route) => route.fulfill({ status: 204 }))
})

for (const locale of ['ru', 'en'] as const) {
  const copy = loadCopy(locale)
  const originPath = '/' + locale
  const prefix = locale === 'en' ? '/en' : ''
  const openFullReport = (page: Page) => page.locator('.synthesis-links a[href="#full-report"]').click()

  test(`AT-104 ${locale}: пройти порцию, открыть шкалу и перенести ответы один раз после потери ответа сервера`, async ({ page, baseURL, browserName }) => {
    test.skip(!process.env['DEV_SESSION_TOKEN'], 'Нужна локальная имитация входа')
    test.setTimeout(150_000)
    await page.setViewportSize({ width: 390, height: 844 })
    const pending = await answerAndFinish(page, locale, copy)
    await openFullReport(page)
    const row = page.locator('[data-profile-section="triads"] [data-profile-scale="NAR"]')
    const guide = row.locator('a[href$="/archetypes/nar"]')
    await guide.press('Enter')
    await expect(page).toHaveURL((url) => url.pathname === prefix + '/archetypes/nar' && !url.search)
    await expect(page.getByRole('heading', { name: copy.archetypeGuide.life, level: 2 })).toBeVisible()
    await page.goBack()
    await expect(guide).toBeVisible()
    await expect.poll(() => page.evaluate(() => JSON.parse(sessionStorage.getItem('quiz_pending:guest') ?? 'null')))
      .toEqual(expect.objectContaining({ answers: pending.answers, skipped: pending.skipped }))

    await page.getByRole('link', { name: copy.quiz.guestBanner.save, exact: true }).press('Enter')
    await expect(page).toHaveURL((url) =>
      url.pathname === '/sign-in' && url.searchParams.get('callbackURL') === prefix + '/test#quiz-results'
    )
    const email = `e2e-entry-${browserName}-${locale}-${randomUUID()}@archetest.test`
    const transfers: string[] = []
    await page.route('**/test', async (route) => {
      const body = route.request().postData()
      if (route.request().method() !== 'POST' || !body?.includes(String(pending.seed))) {
        await route.continue()
        return
      }
      transfers.push(body)
      if (transfers.length === 1) {
        const response = await route.fetch()
        expect(response.ok()).toBe(true)
        await route.abort('failed')
      } else {
        await route.continue()
      }
    })
    await signInReportFixture(page, baseURL, email)
    await page.goto(`${originPath}/test#quiz-results`)
    await expect(page.getByText(copy.quiz.submitError, { exact: true })).toBeVisible({ timeout: 20_000 })
    // Возврат по #quiz-results переводит фокус в сводку на следующем кадре.
    // Дождёмся перехода, чтобы Enter пришёл на кнопку повтора.
    await expect(page.locator('#quiz-results')).toBeFocused()
    await page.getByRole('button', { name: copy.quiz.container.retry, exact: true }).press('Enter')
    await expect.poll(() => transfers.length).toBe(2)
    await expect(page.getByText(copy.quiz.portionSummary.status.saved, { exact: true })).toBeVisible({
      timeout: 30_000,
    })
    expect(transfers).toHaveLength(2)
    expect(JSON.parse(transfers[0]!)).toEqual(JSON.parse(transfers[1]!))
    expect(JSON.parse(transfers[1]!)).toEqual(expect.arrayContaining([
      expect.objectContaining({ seed: pending.seed, answers: pending.answers, skipped: pending.skipped }),
    ]))
    await page.reload()
    expect(transfers).toHaveLength(2)
    await page.goto(`${originPath}/history`)
    await page.getByRole('tab', { name: copy.history.portions }).click()
    const items = page.getByRole('tabpanel', { name: copy.history.portions }).getByRole('listitem')
    await expect(items).toHaveCount(1)

    await page.context().clearCookies()
    await signInReportFixture(page, baseURL, `e2e-entry-other-${randomUUID()}@archetest.test`)
    await page.goto(`${originPath}/profile`)
    await expect(page.getByText(copy.profilePage.empty, { exact: true })).toBeVisible()
    expect(transfers).toHaveLength(2)
  })

  test(`AT-163 ${locale}: заголовки политики и пример для шкалы без жизненных ситуаций`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 })
    await page.goto(originPath + '/privacy')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.privacy.title)
    await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    await page.goto(originPath + '/archetypes/ina')
    await expect(page.getByRole('heading', { name: copy.archetypeGuide.situation, level: 2 })).toBeVisible()
  })

  test(`AT-104 ${locale}: старые ссылки, различие нуля и пропуска, SVG пояснения`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(originPath + '/example')
    await stageGuestReport(page, locale)
    await page.goto(`${originPath}#quiz-results`)
    await expect(page).toHaveURL((url) => url.pathname === prefix + '/test' && url.hash === '#quiz-results')
    await page.getByRole('button', { name: copy.cookieConsent.necessaryOnly, exact: true }).click()
    await openFullReport(page)
    const zero = page.locator('[data-profile-scale="INA"]')
    const missing = page.locator('[data-profile-scale="HYI"]')
    await expect(zero).toBeVisible()
    await expect(missing).toBeVisible()
    await expect(zero).toContainText('0%')
    await expect(missing).toContainText(copy.profileSections.noData)
    await page.getByText(copy.profileDetails.scoreMethod, { exact: true }).press('Enter')
    await expect(page.locator('[data-score-coverage-example] svg')).toHaveCount(2)
    for (const hash of ['#quiz-guidance', '#quiz-saved-result']) {
      await page.goto(originPath + hash)
      await expect(page).toHaveURL((url) => url.pathname === prefix + '/test' && url.hash === hash)
    }
    await page.goto(originPath + '#my-profile')
    await expect(page).toHaveURL((url) =>
      url.pathname === '/sign-in' && url.searchParams.get('callbackURL') === prefix + '/profile'
    )
  })

  test(`AT-104 ${locale}: личная сводка, история, сравнение дат и оба формата PDF`, async (
    { page, baseURL, browserName },
    info,
  ) => {
    test.skip(!process.env['DEV_SESSION_TOKEN'], 'Нужна локальная имитация входа')
    test.setTimeout(150_000)
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      window.print = () => {
        window.dispatchEvent(new Event('beforeprint'))
      }
    })
    await signInReportFixture(page, baseURL)
    await page.goto(`${originPath}/profile`)
    await page.getByRole('button', { name: copy.cookieConsent.necessaryOnly, exact: true }).click()
    await page.locator('.synthesis-links a[href="#profile-changes"]').click()
    const summary = page.getByRole('region', { name: copy.profilePage.summary.title })
    await expect(summary).toBeVisible()
    await summary.getByRole('link', { name: copy.history.whatChanged }).click()
    await expect(page).toHaveURL((url) => url.hash === '#recent-profile-change')
    await expect(page.locator('#recent-profile-change')).toBeVisible()
    const timeline = page.getByRole('group', { name: copy.history.timeline })
    await timeline.getByRole('button').nth(1).press('Enter')
    await page.locator('[role="button"][data-radar-scale="PAR"]').press('Enter')
    const earlier = page.getByRole('combobox', { name: copy.history.earlier })
    await earlier.selectOption({ index: 0 })
    await expect(page.getByRole('combobox', { name: copy.history.later })).toBeVisible()
    const changes = page.getByRole('tabpanel', { name: copy.history.changes })
    await expect(changes.getByRole('status')).toContainText(locale === 'ru' ? 'п. п.' : 'pp')
    await page.getByRole('button', { name: copy.history.backToRadar }).press('Enter')
    await expect(page.locator('[role="button"][data-radar-scale="PAR"]')).toBeFocused()
    await expect(timeline.getByRole('button').nth(1)).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('link', { name: copy.history.profile }).click()
    await expect(page.locator('#profile-summary')).toBeVisible()
    await openFullReport(page)

    const report = page.locator('#cumulative-result-report')
    for (const format of ['brief', 'full'] as const) {
      await page.getByRole('radio', { name: copy.print[format], exact: true }).check()
      await expect(report).toHaveAttribute('data-report-format', format)
      await expect(report.locator('[data-report-methodology]')).toContainText(
        locale === 'ru' ? /Банк вопросов 4.*Расчёт 2/ : /Question bank 4.*Scoring 2/,
      )
      if (format === 'full') {
        await expect(report.locator('[data-report-scale]')).toHaveCount(27)
      }
      await page.getByRole('button', { name: copy.print.button, exact: true }).click()
      await expect(report).toHaveAttribute('data-print-active', '')
      await page.emulateMedia({ media: 'print' })
      await expect(page.getByRole('navigation', { name: copy.quiz.resultNavigation.title })).toBeHidden()
      if (browserName === 'chromium') {
        const pdf = await page.pdf({
          path: info.outputPath(`${locale}-${format}-print.pdf`),
          preferCSSPageSize: true,
          format: 'A4',
          printBackground: true,
        })
        if (format === 'brief') { expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1) }
      }
      await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
      await page.emulateMedia({ media: 'screen' })
      await expect(page.locator('html')).toHaveClass(/\bdark\b/)
      const pendingDownload = page.waitForEvent('download', { timeout: 60_000 })
      await page.getByRole('button', { name: copy.print.downloadPdf, exact: true }).click()
      const download = await pendingDownload
      const path = info.outputPath(`${locale}-${format}-download.pdf`)
      await download.saveAs(path)
      expect((await readFile(path)).subarray(0, 4).toString()).toBe('%PDF')
    }
  })
}
