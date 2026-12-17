/// <reference lib="dom" />

import type { Page } from '@playwright/test'

export const REPORT_OWNER = 'e2e-report-owner@archetest.test'

export function isLocalReportUrl(baseURL?: string) {
  if (!baseURL) { return false }
  const url = URL.parse(baseURL)
  return !!url && !url.username && !url.password && !url.search && !url.hash && url.pathname === '/'
    && ['http://localhost:3012', 'http://127.0.0.1:3012'].includes(url.origin)
}

export async function signInReportFixture(page: Page, baseURL: string | undefined, email = REPORT_OWNER) {
  const token = process.env['DEV_SESSION_TOKEN']
  if (!baseURL || !isLocalReportUrl(baseURL) || !token || !email.endsWith('@archetest.test')) {
    throw new Error('Для синтетической сессии нужен локальный сервер и DEV_SESSION_TOKEN')
  }
  const url = new URL('/api/auth/dev-session', baseURL)
  url.searchParams.set('email', email)
  // Служебный заголовок не должен попадать в журнал Playwright.
  const response = await fetch(url, { headers: { 'x-dev-session-token': token }, redirect: 'manual' }).catch(() => null)
  const name = 'better-auth.session_token'
  const cookie = response?.headers.getSetCookie().find((value) => value.startsWith(name + '='))
  const value = cookie?.split(';')[0].slice(name.length + 1)
  if (response?.status !== 307 || !value) { throw new Error('Не удалось подготовить локальную сессию') }
  await page.context().addCookies([{ url: url.origin + '/', name, value, httpOnly: true, sameSite: 'Lax' }])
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
