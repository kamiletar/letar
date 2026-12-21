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
