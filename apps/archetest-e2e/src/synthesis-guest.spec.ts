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
        previewScores: { BAR: 41, DPR: 23, PAR: 75, BOR: 65, HIS: 55, OBC: 25 },
        previewRelevantCounts: { BAR: 21, DPR: 23, PAR: 20, BOR: 20, HIS: 20, OBC: 20 },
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
  await page.locator('#beyond-character a[href="#reading-energy"]').click()
  await expect(page.locator('#reading-energy [data-urgent]')).toBeVisible()
  await page.locator('#reading-energy a[href="#axis-BAR"]').click()
  await expect(radar.locator('#result-scale')).toHaveValue('BAR')
  await radar.getByRole('button', { name: 'Mood states', exact: true }).click()
  await radar.locator('[data-state-scale="DPR"]').click()
  await radar.locator('a[href="#reading-interest"]').click()
  await expect(page.locator('#reading-interest [data-urgent]')).toBeVisible()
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
  const chapter = page.locator('#reading-rhythm')
  await page.locator('#beyond-character a[href="#reading-rhythm"]').press('Enter')
  await expect(chapter).toBeFocused()
  await expect(chapter).toContainText('РАССДВГ')
  await expect(chapter.locator('a[href^="#axis-"]')).toHaveCount(1)
  await chapter.locator('summary').filter({ hasText: 'Каково быть' }).press('Enter')
  const moment = chapter.locator('[data-vignette]').first()
  await moment.getByRole('button', { name: 'Узнаю себя' }).press('Enter')
  await moment.getByRole('button', { name: 'В карточку' }).click()
  await moment.getByRole('link', { name: /В карточке/ }).click()
  const preview = page.locator('[data-card-preview]')
  await expect(preview).toContainText(await moment.locator('.hz-quote').innerText())
  await expect(preview).not.toContainText(/62%|РАССДВГ|AuDHD|INA|ASD/)
  await page.goBack()
  await expect(moment.getByRole('button', { name: 'Узнаю себя' })).toHaveAttribute('aria-pressed', 'true')
  await chapter.locator('a[href="#axis-INA"]').click()
  await expect(page.locator('#result-scale')).toHaveValue('INA')
  await page.locator('#quiz-result-radar a[href="#reading-focus"]').click()
  await expect(page.locator('#reading-focus')).toBeFocused()
  await page.locator('#reading-focus h2').waitFor()
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.evaluate(() => {
    document.documentElement.style.removeProperty('font-size')
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.locator('#reading-focus')).toBeVisible()
  await page.locator('#reading-focus a[href="#beyond-character"]').first().click()
  await page.locator('#beyond-character a[href="#reading-light"]').click()
  const light = page.locator('#reading-light')
  await expect(light.locator('[data-triad-part]')).toHaveCount(3)
  await light.locator('a[href="#reading-dark"]').press('Enter')
  const dark = page.locator('#reading-dark')
  await expect(dark).toBeFocused()
  await expect(dark).toContainText('PSY')
  await dark.locator('a[href="#report-hexagram"]').click()
  await expect(page.locator('#report-hexagram')).toBeVisible()
  await page.locator('#charts a[href="#reading-light"]:visible').first().click()
  await expect(light).toBeFocused()
  await light.locator('a[href="#beyond-character"]').first().click()
  await page.locator('#beyond-character summary').filter({ hasText: /внимание/ }).click()
  await page.locator('#beyond-character a[href="#axis-INA"]').click()
  await expect(page).toHaveURL(/#axis-INA$/)
  await expect(page.locator('#quiz-result-radar')).toBeVisible()
  await expect(page.locator('#result-scale')).toHaveValue('INA')
  await page.goBack()
  await expect(chart).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('AT-267: личные отметки, карточка и последовательный переход по вкладкам', async ({ page, baseURL }) => {
  test.skip(!isLocalReportUrl(baseURL), 'Только синтетический результат')
  await page.setViewportSize({ width: 360, height: 780 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Только необходимые', exact: true }).click()
  await page.evaluate(() =>
    sessionStorage.setItem(
      'quiz_pending:guest',
      JSON.stringify({
        completed: true,
        mode: 'full',
        bankVersion: 4,
        seed: 20261228,
        locale: 'ru',
        answers: Array.from({ length: 50 }, (_, i) => ({ questionId: 'book-example-' + i, selectedOption: 1 })),
        previewScores: { SZD: 82, AVD: 74 },
        previewRelevantCounts: { SZD: 26, AVD: 25 },
      }),
    )
  )
  await page.goto('/test#quiz-results')
  const link = (name: string) => page.getByRole('link', { name, exact: true })
  await page.getByRole('button', { name: 'Разобрать черту', exact: true }).click()
  const role = page.locator('[data-portrait-role]')
  await role.locator('summary').filter({ hasText: 'Каково быть' }).press('Enter')
  const scenes = role.locator('[data-vignette]')
  for (const [i, name] of ['Узнаю себя', 'Отчасти', 'Совсем не про меня'].entries()) {
    await scenes.nth(i).getByRole('button', { name, exact: true }).click()
  }
  await scenes.first().getByRole('button', { name: 'В карточку', exact: true }).click()
  await page.getByRole('link', { name: 'Посмотреть мои отметки · 3' }).click()
  await expect(page.locator('#portrait-notes')).toBeFocused()
  const notes = page.locator('[data-portrait-notes]')
  await expect(notes).toContainText('Узнаю себя')
  await expect(notes).toContainText('Отчасти')
  await expect(page.locator('#character-preview')).toContainText('82%')
  await link('Перейти на вкладку «Ситуации»').press('Enter')
  await expect(page.locator('#situations')).toBeFocused()
  await link('Перейти на вкладку «Графики»').click()
  await expect(page.locator('#charts')).toBeVisible()
  await link('Перейти на вкладку «Близким»').click()
  const card = page.locator('#guide-card')
  await expect(card).toBeVisible()
  await card.locator('textarea').first().fill('Давай погуляем в тишине.')
  const preview = card.locator('[data-card-preview]')
  await expect(preview).toContainText('Давай погуляем в тишине.')
  await expect(preview).not.toContainText(/82%|SZD|Отшельник|AVD|шизоид/i)
  const download = page.waitForEvent('download')
  await card.getByRole('button', { name: 'Скачать PNG' }).click()
  expect((await download).suggestedFilename()).toMatch(/\.png$/)
  await page.goBack()
  await expect(page.locator('#charts')).toBeVisible()
  await page.goForward()
  await expect(preview).toContainText('Давай погуляем в тишине.')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(card).toBeVisible()
  await expect(card.locator('textarea')).toHaveCount(0)
  await page.locator('.synthesis-nav').getByText('Близким', { exact: true }).click()
  await expect(page.locator('#my-instruction')).toBeFocused()
  const shortcut = page.locator('#my-instruction a[href="#guide-card"]')
  await expect(shortcut).toBeVisible({ timeout: 2500 })
  await shortcut.click()
  await expect(card).toBeFocused()
})

test('AT-270: книга, иллюстрация персонажа, закладка и короткая фраза', async ({ page, baseURL }) => {
  test.skip(!isLocalReportUrl(baseURL), 'Только вымышленный локальный профиль')
  await page.setViewportSize({ width: 360, height: 820 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/en')
  await page.getByRole('button', { name: 'Necessary only', exact: true }).click()
  await page.evaluate(() =>
    sessionStorage.setItem(
      'quiz_pending:guest',
      JSON.stringify({
        completed: true,
        mode: 'full',
        bankVersion: 4,
        seed: 20261228,
        locale: 'en',
        answers: Array.from({ length: 50 }, (_, i) => ({ questionId: 'volume-' + i, selectedOption: 1 })),
        previewScores: {
          SZD: 82,
          HIS: 69,
          INA: 76,
          ALX: 64,
          ASD: 70,
          DPR: 90,
          RES_PHYS: 0,
          RES_AFF: 73.3,
          SPEC_INT: 58.1,
        },
        previewRelevantCounts: {
          SZD: 21,
          HIS: 17,
          INA: 9,
          ALX: 18,
          ASD: 24,
          DPR: 42,
          RES_PHYS: 10,
          RES_AFF: 15,
          SPEC_INT: 11,
        },
      }),
    )
  )
  await page.goto('/en/test#quiz-results')
  await expect(page.locator('[data-personal-story]')).toContainText('Preliminary')
  const character = page.locator('[data-role-card]')
  await character.locator('summary').press('Enter')
  await expect(character).not.toContainText(/INA|ASD|DPR|82%/)
  const file = page.waitForEvent('download')
  await character.getByRole('button').click()
  expect((await file).suggestedFilename()).toBe('my-character.png')
  const index = page.locator('#book-index')
  await index.locator(':scope > a[href="#reading-library"]').click()
  await expect(page.locator('#reading-library')).toBeFocused()
  await expect(page.locator('[data-starters] a[target]')).toHaveCount(3)
  await page.locator('#reading-library a[href="#book-index"]').first().click()
  await index.locator('summary').press('Enter')
  await index.locator('details a[href="#reading-feelings"]').click()
  const chapter = page.locator('#reading-feelings')
  await chapter.getByRole('button', { name: 'Mark as read' }).click()
  await chapter.locator('a[href="#book-index"]').click()
  await expect(index.locator('details a[href="#reading-feelings"]')).toContainText('Read')
  await index.locator('details a[href="#reading-body"]').click()
  const body = page.locator('#reading-body')
  await expect(body).toContainText('RES_PHYS · 0%')
  await body.locator('a[href="#axis-RES_PHYS"]').press('Enter')
  const chart = page.locator('#quiz-result-radar')
  await expect(chart.locator('select')).toHaveValue('RES_PHYS')
  await chart.getByRole('button', { name: 'Everyday experience', exact: true }).click()
  await expect(chart.locator('text[data-radar-scale]')).toHaveCount(3)
  await expect(chart.locator('option[value=SPEC_INT]')).toContainText('INT · Special interests')
  await chart.locator('select').selectOption('RES_AFF')
  await expect(chart.locator('[data-result-reading]')).toContainText('73.3%')
  await chart.locator('select').selectOption('SPEC_INT')
  await chart.locator('a[href="#reading-interests"]').click()
  await expect(page.locator('#reading-interests')).toContainText('SPEC_INT · 58.1%')
  await page.locator('#reading-interests a[href="#book-index"]').click()
  await index.locator('details a[href="#reading-body"]').click()
  const stories = page.locator('#reading-body .book-role > details').nth(1)
  await stories.locator(':scope > summary').click()
  await page.locator('#reading-body a[href="#book-index"]').click()
  await index.getByRole('link', { name: /^Resume/ }).click()
  await expect(page.locator('#reading-body')).toBeVisible()
  await expect(stories).toHaveAttribute('open', '')
  await page.locator('#reading-body a[href="#book-index"]').click()
  await index.locator('details a[href="#trait-SZD"]').click()
  await page.locator('[data-portrait-role] summary').filter({ hasText: '3 stories' }).press('Enter')
  const short = page.locator('[data-short]').first()
  await short.locator('summary').press('Enter')
  await short.locator('textarea').fill('Let’s talk after dinner.')
  await short.getByRole('button').click()
  await short.getByRole('link').click()
  await expect(page.locator('#guide-card textarea')).toHaveValue('Let’s talk after dinner.')
  await expect(page.locator('[data-card-preview]')).not.toContainText(/SZD|82%|HIS/)
})
