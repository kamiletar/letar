/// <reference lib="dom" />

import { clickWithHydrationRetry } from '@letar/e2e-testing'
import { expect, type Page, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

type Messages = {
  cookieConsent: { customize: string }
  nav: { menu: string }
  moodCheckIn: { title: string; skip: string }
  quiz: Record<'start' | 'progress' | 'autoAdvance' | 'prev' | 'next' | 'deferQuestion' | 'finish', string> & {
    guidance: { title: string; continue: string }
    pause: { action: string; title: string; resume: string }
    portionReview: Record<'title' | 'summary' | 'returnUnresolved' | 'finish', string>
    portionSummary: Record<'title' | 'answered' | 'skipped' | 'noTrait', string> & { status: { inTab: string } }
    restart: Record<'title' | 'cancel' | 'repeatPortion', string>
  }
}

function readMessages(locale: 'ru' | 'en'): Messages {
  return JSON.parse(readFileSync(resolve(__dirname, '../../archetest/messages', `${locale}.json`), 'utf8')) as Messages
}

const locales = [
  { locale: 'ru', path: '/test', messages: readMessages('ru'), viewport: { width: 320, height: 640 } },
  { locale: 'en', path: '/en/test', messages: readMessages('en'), viewport: { width: 390, height: 844 } },
] as const

test.use({ trace: 'off', screenshot: 'off', video: 'off' })

test.beforeEach(async ({ baseURL, page }) => {
  const hostname = baseURL && new URL(baseURL).hostname
  test.skip(
    hostname !== 'localhost' && hostname !== '127.0.0.1',
    'Синтетический сценарий запускается на локальном сервере',
  )
  await page.route('**/api/consent', (route) => route.fulfill({ status: 204 }))
})

async function openFirstQuestion(page: Page, path: string, m: Messages) {
  // Явный префикс выбирает русский до канонического перенаправления на /test.
  await page.goto(path === '/test' ? '/ru/test' : path)
  await expect(page).toHaveURL((url) => url.pathname === path)
  const cookie = page.getByRole('button', { name: m.cookieConsent.customize, exact: true })
  await expect(cookie).toBeVisible()
  const start = page.getByRole('button', { name: m.quiz.start, exact: true })
  await expect(start).toBeDisabled()
  const consent = page.getByTestId('disclaimer-consent-checkbox')
  await expect(consent).toBeVisible()
  await clickWithHydrationRetry(consent, { locator: start, state: 'enabled' })
  await start.click()
  const instructions = page.locator('#quiz-guidance')
  await expect(instructions.getByRole('heading', { name: m.quiz.guidance.title })).toBeVisible()
  await expect(instructions.getByRole('listitem')).toHaveCount(3)
  await instructions.getByRole('button', { name: m.quiz.guidance.continue, exact: true }).click()
  await expect(page.getByRole('heading', { name: m.moodCheckIn.title })).toBeVisible()
  await page.getByRole('button', { name: m.moodCheckIn.skip, exact: true }).click()
  await expect(page.getByTestId('quiz-option').first()).toBeVisible()
  await expect(cookie).toBeVisible()

  const number = page.getByTestId('quiz-question-number')
  const total = Number((await number.innerText()).match(/\d+$/)?.[0])
  expect(total).toBeGreaterThan(2)
  return {
    total,
    at: (index: number) =>
      expect(number).toHaveText(m.quiz.progress.replace('{current}', String(index)).replace('{total}', String(total))),
  }
}

async function useManualNavigation(page: Page, m: Messages) {
  const toggle = page.getByRole('switch', { name: m.quiz.autoAdvance })
  await expect(toggle).toBeChecked()
  await toggle.press('Space')
  await expect(toggle).not.toBeChecked()
}

function summary(page: Page, m: Messages) {
  return page.getByRole('region', { name: m.quiz.portionSummary.title })
}

function readPreview(page: Page) {
  return page.evaluate(() => {
    const raw = sessionStorage.getItem('quiz_pending:guest') ?? sessionStorage.getItem('quiz_pending')
    if (!raw) { return null }
    const { bankVersion, previewScores, previewRelevantCounts } = JSON.parse(raw) as {
      bankVersion?: number
      previewScores?: Record<string, number>
      previewRelevantCounts?: Record<string, number>
    }
    return { bankVersion, previewScores, previewRelevantCounts }
  })
}

for (const { locale, path, messages: m, viewport } of locales) {
  test(`AT-059 ${locale}: один ответ, возврат к черновику и подтверждение пропусков`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize(viewport)
    const { total, at } = await openFirstQuestion(page, path, m)
    const option = page.getByTestId('quiz-option').first()
    await at(1)
    await option.click()
    await at(2)
    await expect(page.getByTestId('quiz-scenario')).toBeFocused()
    await page.getByRole('button', { name: m.quiz.prev, exact: true }).press('Enter')
    await at(1)
    await expect(option).toHaveAttribute('aria-pressed', 'true')

    await useManualNavigation(page, m)
    await page.getByRole('button', { name: m.quiz.next, exact: true }).press('Enter')
    await at(2)
    await page.getByRole('button', { name: m.quiz.pause.action, exact: true }).click()
    await expect(page.getByRole('heading', { name: m.quiz.pause.title })).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: m.quiz.pause.resume.replace('{number}', '2'), exact: true }).click()
    await at(2)
    await expect(page.getByRole('switch', { name: m.quiz.autoAdvance })).not.toBeChecked()

    const defer = page.getByRole('button', { name: m.quiz.deferQuestion, exact: true })
    const toLast = async () => {
      for (let i = 2; i < total; i++) {
        await defer.click()
        await at(i + 1)
      }
    }
    await toLast()
    const finish = page.getByRole('button', { name: m.quiz.finish, exact: true })
    await expect(finish).toBeDisabled()
    await page.getByTestId('quiz-skip').click()
    await finish.click()
    const review = page.getByRole('dialog', { name: m.quiz.portionReview.title })
    await expect(review).toContainText(
      m.quiz.portionReview.summary
        .replace('{answered}', '1').replace('{skipped}', '1').replace('{unresolved}', String(total - 2)),
    )
    await review.getByRole('button', { name: m.quiz.portionReview.returnUnresolved, exact: true }).click()
    await at(2)
    await toLast()
    await finish.click()
    await review.getByRole('button', { name: m.quiz.portionReview.finish, exact: true }).click()
    const result = summary(page, m)
    // У отдельных шкал на радаре может быть тот же счётчик, что и у порции.
    const counts = result.getByRole('group', { name: m.quiz.portionSummary.title, exact: true })
    await expect(counts.getByText(m.quiz.portionSummary.answered.replace('{count}', '1'), { exact: true }))
      .toBeVisible()
    const snapshot = await readPreview(page)
    expect(snapshot?.bankVersion).toBe(5)
    // Единственный ответ может затронуть одну или несколько черт либо только другие шкалы.
    const positive = ['PAR', 'SZD', 'SZT', 'ANT', 'BOR', 'HIS', 'NAR', 'AVD', 'DEP', 'OBC'].filter(
      (code) => (snapshot?.previewScores?.[code] ?? 0) > 0,
    )
    const checkLimitedResult = async () => {
      const traits = page.locator('.synthesis-traits [data-trait-code]')
      await expect(traits).toHaveCount(Math.min(positive.length, 3))
      for (let i = 0; i < Math.min(positive.length, 3); i++) {
        const trait = traits.nth(i)
        expect(positive).toContain(await trait.getAttribute('data-trait-code'))
        await expect(trait).toContainText(locale === 'ru' ? 'Предварительно' : 'Preliminary')
      }
      const tabs = page.locator('.synthesis-nav')
      await tabs.getByRole('link', { name: locale === 'ru' ? 'Ситуации' : 'Situations', exact: true }).click()
      const situations = page.locator('#situations')
      if (positive.length) {
        await expect(situations.locator('a[href="#result-story"]')).toBeVisible()
      } else {
        await expect(situations.getByText(m.quiz.portionSummary.noTrait, { exact: true })).toBeVisible()
      }
      await tabs.getByRole('link', { name: locale === 'ru' ? 'Портрет' : 'Portrait', exact: true }).click()
      await expect(result).toBeVisible()
    }
    await checkLimitedResult()
    await page.locator('.synthesis-links a[href="#full-report"]').click()
    await page.getByRole('button', { name: m.quiz.restart.repeatPortion, exact: true }).click()
    const restart = page.getByRole('dialog', { name: m.quiz.restart.title })
    await restart.getByRole('button', { name: m.quiz.restart.cancel, exact: true }).click()
    await page.locator('#full-report .synthesis-back').click()
    await expect(result).toBeVisible()
    await page.reload()
    await expect(result).toBeVisible()
    expect(await readPreview(page)).toEqual(snapshot)
    await checkLimitedResult()
    await expect(result).toContainText(m.quiz.portionSummary.skipped.replace('{count}', String(total - 1)))
  })

  test(`AT-059 ${locale}: обычная порция с пропуском сохраняет значения и покрытие после F5`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize(viewport)
    const { total, at } = await openFirstQuestion(page, path, m)
    await useManualNavigation(page, m)
    for (let i = 1; i <= total; i++) {
      await at(i)
      if (i === 2) {
        await page.getByTestId('quiz-skip').click()
        await expect(page.getByTestId('quiz-skip')).toHaveAttribute('aria-pressed', 'true')
      } else {
        await page.getByTestId('quiz-option').nth((i - 1) % 4).click()
      }
      await page.getByRole('button', { name: m.quiz[i === total ? 'finish' : 'next'], exact: true }).click()
    }
    const result = summary(page, m)
    await expect(result).toContainText(m.quiz.portionSummary.answered.replace('{count}', String(total - 1)))
    await expect(result).toContainText(m.quiz.portionSummary.skipped.replace('{count}', '1'))
    const snapshot = await readPreview(page)
    expect(snapshot?.bankVersion).toBe(5)
    expect(Object.keys(snapshot?.previewScores ?? {}).length).toBeGreaterThan(0)
    expect(Object.values(snapshot?.previewRelevantCounts ?? {}).some((count) => count > 0)).toBe(true)
    await page.reload()
    await expect(result).toContainText(m.quiz.portionSummary.status.inTab)
    await expect(result).toContainText(m.quiz.portionSummary.answered.replace('{count}', String(total - 1)))
    await expect(result).toContainText(m.quiz.portionSummary.skipped.replace('{count}', '1'))
    expect(await readPreview(page)).toEqual(snapshot)
  })

  for (const width of [768, 1440]) {
    test(`AT-059 ${locale}: ${width}px, клавиатура и увеличенный текст в обеих темах`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const { at } = await openFirstQuestion(page, path, m)
      await at(1)
      await page.addStyleTag({ content: 'html { font-size: 150% !important }' })
      for (const theme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: theme })
        await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`))
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        if (width === 768) {
          await expect(page.getByRole('button', { name: m.nav.menu, exact: true })).toBeVisible()
        }
        const skip = page.getByTestId('quiz-skip')
        await skip.focus()
        await expect(skip).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(page.getByRole('button', { name: m.quiz.deferQuestion, exact: true })).toBeFocused()
      }
    })
  }
}
