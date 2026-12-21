/// <reference lib="dom" />
import { expect, type Page } from '@playwright/test'
import { isLocalReportUrl } from './report-fixture'

/** Полная гостевая порция в этой вкладке. Все шесть шкал триад и три другие темы имеют пригодные ответы. */
export async function openGuestAlbum(page: Page, baseURL: string | undefined, locale: 'ru' | 'en') {
  if (!isLocalReportUrl(baseURL)) { throw new Error('Нужен локальный стенд Архетеста') }
  const scores = { SZD: 78, OBC: 72, HYI: 85, HUM: 83, KAN: 79, FAI: 76, MAC: 75, ANT: 81, NAR: 80 }
  const counts = { SZD: 15, OBC: 12, HYI: 6, HUM: 8, KAN: 10, FAI: 9, MAC: 8, ANT: 14, NAR: 12 }
  const result = {
    mode: 'full',
    completed: true,
    userId: null,
    bankVersion: 4,
    seed: 20261221,
    locale,
    previewScores: scores,
    previewRelevantCounts: counts,
    skipped: [],
    answers: Array.from({ length: 48 }, (_, n) => ({ questionId: 'fixture-only-guide-' + n, selectedOption: n % 4 })),
  }
  await page.addInitScript(({ origin, result }) => {
    if (location.origin === origin) { sessionStorage.setItem('quiz_pending:guest', JSON.stringify(result)) }
  }, { origin: new URL(baseURL!).origin, result })
  await page.goto(locale === 'ru' ? '/guide' : '/en/guide')
  await page.getByRole('button', { name: locale === 'ru' ? 'Только необходимые' : 'Necessary only', exact: true })
    .click()
  await page.locator('[data-album-open]').press('Enter')
  const dialog = page.getByRole('dialog', { name: locale === 'ru' ? 'Карточки инструкции' : 'Guide cards' })
  await expect(dialog.locator('.album-picture img')).toBeVisible({ timeout: 20000 })
  return dialog
}
