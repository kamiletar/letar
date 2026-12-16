/// <reference lib="dom" />

import { expect, type Page } from '@playwright/test'

export const REPORT_OWNER = 'e2e-report-owner@archetest.test'

export function isLocalReportUrl(baseURL?: string) {
  return !!baseURL && ['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)
}

export async function signInReportFixture(page: Page, baseURL: string | undefined, email = REPORT_OWNER) {
  const token = process.env['DEV_SESSION_TOKEN']
  if (!baseURL || !isLocalReportUrl(baseURL) || !token || !email.endsWith('@archetest.test')) {
    throw new Error('Для синтетической сессии нужен локальный сервер и DEV_SESSION_TOKEN')
  }
  const url = new URL('/api/auth/dev-session', baseURL)
  url.searchParams.set('email', email)
  const response = await page.request.get(url.href, {
    headers: { 'x-dev-session-token': token },
    maxRedirects: 0,
  })
  expect(response.status()).toBe(307)
}

export async function stageGuestReport(page: Page, locale: 'ru' | 'en') {
  const scores = {
    PAR: 13.1,
    HIS: 17.5,
    BOR: 27.2,
    OBC: 7.2,
    INA: 0,
    HUM: 34,
    KAN: 40,
    FAI: 57,
    MAC: 15,
    NAR: 23,
    ANT: 11,
    SAD: 7,
    MAS: 19,
  }
  const counts = { ...Object.fromEntries(Object.keys(scores).map((code) => [code, 3])), HYI: 0 }
  const answers = Array.from({ length: 12 }, (_, index) => ({ questionId: `fixture-only-${index}`, selectedOption: 1 }))
  await page.evaluate(({ scores, counts, answers, locale }) => {
    sessionStorage.setItem(
      'quiz_pending:guest',
      JSON.stringify({
        completed: true,
        mode: 'full',
        bankVersion: 4,
        seed: 20261216,
        locale,
        answers,
        previewScores: scores,
        previewRelevantCounts: counts,
      }),
    )
  }, { scores, counts, answers, locale })
}
