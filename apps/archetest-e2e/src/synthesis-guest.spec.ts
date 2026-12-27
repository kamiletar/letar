import { expect, test } from '@playwright/test'
import { isLocalReportUrl } from './report-fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off' })

test('AT-259: гостевой портрет раскрывает десять черт и возвращает из радара к выбранной черте', async ({ page, baseURL }) => {
  test.skip(!isLocalReportUrl(baseURL), 'Гостевой сценарий использует локальный сервер')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/en')
  await page.getByRole('button', { name: 'Necessary only', exact: true }).click()
  await page.evaluate(() => {
    sessionStorage.setItem(
      'quiz_pending:guest',
      JSON.stringify({
        completed: true,
        mode: 'full',
        bankVersion: 4,
        seed: 20261221,
        locale: 'en',
        answers: Array.from({ length: 25 }, (_, index) => ({
          questionId: 'synthesis-fixture-' + index,
          selectedOption: 1,
        })),
        previewScores: { PAR: 75, BOR: 65, HIS: 55, OBC: 25 },
        previewRelevantCounts: { PAR: 20, BOR: 20, HIS: 20, OBC: 20 },
      }),
    )
  })
  await page.goto('/en/test#quiz-results')

  await expect(page.locator('#character-preview')).toContainText('When trust is uncertain')
  const intro = page.locator('.result-intro')
  const summary = intro.getByRole('button', { name: 'How to read your results' })
  await expect(summary).toHaveAttribute('aria-expanded', 'true')
  await intro.getByText('Radar and triads', { exact: true }).press('Enter')
  await intro.getByRole('link', { name: 'Explore my chart' }).click()
  await expect(page.locator('#quiz-result-radar')).toBeVisible()
  await page.goBack()
  await intro.getByRole('button', { name: 'Don’t show again' }).click()
  await expect(summary).toBeFocused()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(summary).toHaveAttribute('aria-expanded', 'false')
  await summary.click()
  await expect(intro.getByText('Radar and triads', { exact: true })).toBeVisible()
  await summary.click()
  const rows = page.locator('.synthesis-traits [data-trait-code]')
  const expand = page.getByRole('button', { name: 'Show all 10 traits', exact: true })
  const collapse = page.getByRole('button', { name: 'Show top three', exact: true })
  await expect(rows).toHaveCount(3)
  await expand.click()
  await expect(rows).toHaveCount(10)
  await collapse.click()
  await expect(rows).toHaveCount(3)
  await expect(expand).toBeFocused()

  await expand.click()
  await expect(rows.nth(3)).toHaveAttribute('data-trait-code', /^[A-Z]{3}$/)
  const code = await rows.nth(3).getAttribute('data-trait-code')
  await rows.nth(3).click()
  await expect(page).toHaveURL(new RegExp('#trait-' + code + '$'))
  await page.getByRole('button', { name: 'Show on radar', exact: true }).click()
  const radar = page.locator('#quiz-result-radar')
  await expect(radar).toBeFocused()
  await expect(radar.locator('#result-scale')).toHaveValue(code!)
  await page.goBack()
  await expect(page.locator('#trait-' + code)).toBeVisible()
  await page.getByRole('link', { name: 'Back to portrait', exact: true }).click()
  await expect(rows).toHaveCount(10)
})

test('AT-265: от десяти осей к главе, чтению и вниманию после F5', async ({ page, baseURL }) => {
  test.skip(!isLocalReportUrl(baseURL), 'Только локальный гостевой профиль')
  await page.setViewportSize({ width: 320, height: 720 })
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Только необходимые', exact: true }).click()
  await page.evaluate(() => {
    sessionStorage.setItem(
      'quiz_pending:guest',
      JSON.stringify({
        completed: true,
        mode: 'full',
        bankVersion: 4,
        seed: 20261227,
        locale: 'ru',
        answers: Array.from({ length: 50 }, (_, i) => ({ questionId: 'portrait-example-' + i, selectedOption: 1 })),
        previewScores: { SZD: 82, HIS: 74, INA: 62, PAR: 0, OBC: 95 },
        previewRelevantCounts: { SZD: 25, HIS: 26, INA: 22, PAR: 15, OBC: 1 },
      }),
    )
  })
  await page.goto('/test#quiz-results')
  const chart = page.getByRole('group', { name: 'Радар характера' })
  await expect(chart.getByRole('button')).toHaveCount(10)
  await expect(chart.getByRole('button', { name: /Страж.*0%/ })).toBeVisible()
  await expect(chart.getByRole('button', { name: /Лань.*Нет данных/ })).toBeVisible()
  await expect(page.locator('#character-preview')).toContainText('Отшельник и Солнце')
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.evaluate(() => {
    document.documentElement.style.removeProperty('font-size')
  })
  await chart.getByRole('button', { name: /Солнце/ }).click()
  await expect(page.locator('#character-preview')).toContainText('Выразительность')
  await chart.getByRole('button', { name: /Отшельник/ }).press('Enter')
  await page.getByRole('button', { name: 'Разобрать черту', exact: true }).click()
  await expect(page.locator('#trait-SZD')).toBeVisible()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'Место для тишины' })).toBeVisible()
  await expect(page.locator('.chapter-example blockquote')).toHaveCount(2)
  await expect(page.getByRole('link', { name: /Сьюзан Кейн/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Гантрип/ })).toHaveCount(0)
  await page.locator('.chapter-reading summary').press('Enter')
  await expect(page.getByRole('link', { name: /Шизоидное расстройство личности/ })).toHaveAttribute(
    'href',
    /msdmanuals.com\/ru\//,
  )
  await expect(page.getByRole('link', { name: /Triebwasser/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Гантрип/ })).toHaveAttribute('rel', /noreferrer/)
  await page.getByRole('link', { name: 'Кроме характера', exact: true }).click()
  await expect(page.locator('#beyond-character')).toBeFocused()
  await page.locator('#beyond-character summary').filter({ hasText: /внимание/ }).click()
  await page.locator('#beyond-character a[href="#axis-INA"]').click()
  await expect(page).toHaveURL(/#axis-INA$/)
  await expect(page.locator('#quiz-result-radar')).toBeVisible()
  await expect(page.locator('#result-scale')).toHaveValue('INA')
  await page.goBack()
  await expect(chart).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
