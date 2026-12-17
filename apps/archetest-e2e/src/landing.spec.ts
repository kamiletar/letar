/// <reference lib="dom" />

import { clickWithHydrationRetry } from '@letar/e2e-testing'
import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

type Copy = {
  home: {
    action: { start: string; resume: string; result: string }
    time: string
    limits: string
    explore: string
    metaTitle: string
    metaDescription: string
  }
  quiz: {
    start: string
    intro: { title: string; testTitle: string; exampleSummary: string; exampleSynthetic: string }
    guidance: { title: string; continue: string }
    portionReview: { title: string; finish: string }
    portionSummary: { title: string }
    finish: string
    deferQuestion: string
    autoAdvance: string
  }
  moodCheckIn: { skip: string }
  example: { title: string; INA: string; HYI: string }
  methodology: { title: string }
  nav: { menu: string; methodology: string }
  cookieConsent: { necessaryOnly: string; customize: string }
}

const readCopy = (locale: 'ru' | 'en') =>
  JSON.parse(readFileSync(resolve(__dirname, '../../archetest/messages', locale + '.json'), 'utf8')) as Copy
const widths = [[320, 640], [360, 800], [390, 844], [768, 1024], [1440, 900], [1920, 1080], [2560, 1440]] as const

test.use({ trace: 'off', screenshot: 'off', video: 'off' })

test.beforeEach(async ({ baseURL, page }) => {
  const host = baseURL && new URL(baseURL).hostname
  test.skip(host !== 'localhost' && host !== '127.0.0.1', 'Проверка использует только локальный сервер')
  await page.route('**/api/consent', (route) => route.fulfill({ status: 204 }))
})

for (const locale of ['ru', 'en'] as const) {
  const c = readCopy(locale)
  const prefix = locale === 'ru' ? '' : '/en'
  const incoming = locale === 'ru' ? '/ru' : '/en'
  const home = prefix || '/'

  test('AT-131 ' + locale + ': лендинг, пример, методика и возобновление порции', async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 390, height: 844 })
    const testRequests: string[] = []
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === prefix + '/test') { testRequests.push(request.url()) }
    })
    await page.goto(incoming)
    await expect(page.getByRole('heading', { name: c.quiz.intro.title, level: 1 })).toBeVisible()
    await expect(page.getByText(c.home.time)).toBeVisible()
    await expect(page.getByText(c.home.limits)).toBeVisible()
    await expect(page.getByText(c.quiz.intro.exampleSynthetic)).toBeVisible()
    const start = page.getByRole('link', { name: c.home.action.start, exact: true })
    await start.hover()
    await page.getByRole('link', { name: c.home.explore }).click()
    await expect(page.getByRole('heading', { name: c.example.title, level: 1 })).toBeVisible()
    for (const [index, label] of [[1, c.example.INA], [2, c.example.HYI]] as const) {
      await page.locator('summary').nth(index).press('Enter')
      await expect(page.getByText(label, { exact: true })).toBeVisible()
    }
    await page.getByRole('button', { name: c.nav.menu }).click()
    const dialog = page.getByRole('dialog', { name: c.nav.menu })
    await dialog.getByRole('link', { name: c.nav.methodology }).click()
    await expect(page.getByRole('heading', { name: c.methodology.title, level: 1 })).toBeVisible()
    await page.goto(incoming)
    expect(testRequests).toEqual([])
    const testTitle = page.getByRole('heading', { name: c.quiz.intro.testTitle })
    await clickWithHydrationRetry(start, { locator: testTitle, state: 'visible' }, 15_000, 15_000)
    await expect(page).toHaveURL((url) => url.pathname === prefix + '/test', { timeout: 20_000 })
    await expect(testTitle).toBeVisible()
    const startQuiz = page.getByRole('button', { name: c.quiz.start, exact: true })
    await expect(startQuiz).toBeDisabled()
    await clickWithHydrationRetry(page.getByTestId('disclaimer-consent-checkbox'), {
      locator: startQuiz,
      state: 'enabled',
    })
    await startQuiz.click()
    await expect(page.getByRole('heading', { name: c.quiz.guidance.title })).toBeVisible()
    await page.getByRole('button', { name: c.quiz.guidance.continue, exact: true }).click()
    await page.getByRole('button', { name: c.moodCheckIn.skip, exact: true }).click()
    await page.getByTestId('quiz-option').first().click()
    const number = page.getByTestId('quiz-question-number')
    await expect(number).toContainText('2')
    const scenario = await page.getByTestId('quiz-scenario').innerText()
    await page.reload()
    await expect(page.getByTestId('quiz-scenario')).toHaveText(scenario)
    await page.goto(incoming)
    await page.getByRole('link', { name: c.home.action.resume, exact: true }).click()
    await expect(page.getByTestId('quiz-scenario')).toHaveText(scenario)
    const total = Number((await number.innerText()).match(/\d+$/)?.[0])
    expect(total).toBeGreaterThan(2)
    const autoAdvance = page.getByRole('switch', { name: c.quiz.autoAdvance })
    await expect(autoAdvance).toBeChecked()
    await autoAdvance.press('Space')
    await expect(autoAdvance).not.toBeChecked()
    const defer = page.getByRole('button', { name: c.quiz.deferQuestion, exact: true })
    for (let i = 2; i < total; i++) { await defer.click() }
    await page.getByTestId('quiz-skip').click()
    await page.getByRole('button', { name: c.quiz.finish, exact: true }).click()
    await page.getByRole('dialog', { name: c.quiz.portionReview.title })
      .getByRole('button', { name: c.quiz.portionReview.finish, exact: true }).click()
    const result = page.getByRole('region', { name: c.quiz.portionSummary.title })
    await expect(result).toBeVisible()
    await page.goto(incoming)
    await expect(page.getByText(c.quiz.intro.exampleSummary)).toBeVisible()
    await page.getByRole('link', { name: c.home.action.result, exact: true }).click()
    await expect(result).toBeVisible()
  })

  test('AT-131 ' + locale + ': старые и неизвестные якоря', async ({ page }) => {
    test.setTimeout(120_000)
    for (const hash of ['#quiz-guidance', '#quiz-results', '#quiz-saved-result']) {
      await page.goto(incoming + hash)
      await expect(page).toHaveURL((url) => url.pathname === prefix + '/test' && url.hash === hash, { timeout: 20_000 })
      await expect(page.getByRole('heading', { name: c.quiz.intro.testTitle })).toBeVisible()
    }
    await page.goto(incoming + '/express')
    await expect(page).toHaveURL((url) => url.pathname === prefix + '/test')
    await page.goto(incoming + '#unknown')
    await expect(page).toHaveURL((url) => url.pathname === home && url.hash === '#unknown')
    await expect(page.getByRole('heading', { name: c.quiz.intro.title })).toBeVisible()
    await page.goto(incoming + '/privacy')
    await page.goto(incoming + '#my-profile')
    await expect(page).toHaveURL((url) =>
      url.pathname === '/sign-in' && url.searchParams.get('callbackURL') === prefix + '/profile'
    )
    await page.goBack()
    await expect(page).toHaveURL((url) => url.pathname === prefix + '/privacy')
  })

  for (const colorScheme of ['light', 'dark'] as const) {
    test('AT-131 ' + locale + ': адаптивная геометрия, ' + colorScheme, async ({ page, browserName }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.goto(incoming)
      const start = page.getByRole('link', { name: c.home.action.start, exact: true })
      const heading = page.getByRole('heading', { name: c.quiz.intro.title, level: 1 })
      for (const [width, height] of widths) {
        await page.setViewportSize({ width, height })
        await expect(heading).toBeInViewport()
        await expect(start).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        const action = await start.boundingBox()
        expect(action?.height ?? 0).toBeGreaterThanOrEqual(44)
        if (width >= 1440) { await expect(start).toBeInViewport() }
      }
      await page.setViewportSize({ width: 360, height: 800 })
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '150%'
      })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
      // После смены масштаба ResizeObserver публикует новую высоту только на следующем кадре.
      // Проверяем видимость фокуса уже с реальной высотой баннера.
      await expect.poll(() =>
        page.locator('[data-letar-cookie-banner]').evaluate((banner) => {
          const bottom = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)
          return Math.abs(bottom - banner.getBoundingClientRect().height)
        })
      ).toBeLessThan(1)
      if (browserName === 'webkit') {
        // Профиль WebKit по умолчанию обходит ссылки клавишей Tab. Обратный ход
        // проверяем на кнопках, достижимость ссылок отдельно через focus и геометрию.
        const necessary = page.getByRole('button', { name: c.cookieConsent.necessaryOnly, exact: true })
        await necessary.focus()
        await page.keyboard.press('Tab')
        await expect(page.getByRole('button', { name: c.cookieConsent.customize, exact: true })).toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(necessary).toBeFocused()
        await start.focus()
      } else {
        await start.focus()
        await page.keyboard.press('Tab')
        await page.keyboard.press('Shift+Tab')
      }
      await expect(start).toBeFocused()
      await expect(start).toBeInViewport()
      for (const link of await page.locator('#archetest-landing a:visible').all()) {
        await link.focus()
        await expect.poll(() =>
          link.evaluate((el) => {
            const rect = el.getBoundingClientRect()
            return el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
          })
        ).toBe(true)
      }
    })
  }

  test('AT-131 ' + locale + ': статический HTML без JavaScript и медиа', async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: { width: 360, height: 800 },
    })
    try {
      await context.route(/\.(?:png|webp|jpe?g|avif|mp4|woff2)(?:\?|$)/, (route) => route.abort())
      const page = await context.newPage()
      await page.goto(incoming)
      await expect(page.getByRole('heading', { name: c.quiz.intro.title, level: 1 })).toBeVisible()
      await expect(page.getByText(c.quiz.intro.exampleSynthetic)).toBeVisible()
      await expect(page.getByRole('link', { name: c.home.action.start, exact: true })).toHaveAttribute(
        'href',
        prefix + '/test',
      )
      await expect(page).toHaveTitle(c.home.metaTitle)
      await expect(page.locator('meta[name=description]')).toHaveAttribute('content', c.home.metaDescription)
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', c.home.metaTitle)
      const canonical = await page.locator('link[rel=canonical]').getAttribute('href')
      expect(new URL(canonical!, page.url()).pathname).toBe(home)
      await expect(page.locator('link[rel=alternate][hreflang="en"]')).toHaveAttribute('href', /\/en$/)
      await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /index,\s*follow/)
    } finally {
      await context.close()
    }
  })
}
