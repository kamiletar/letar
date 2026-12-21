/// <reference lib="dom" />

import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { signInReportFixture } from './report-fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off', reducedMotion: 'reduce', actionTimeout: 12000 })
test.setTimeout(120000)
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const fits = async (page: Page) => {
  const overflow = await page.evaluate(() => {
    if (document.documentElement.scrollWidth <= innerWidth) { return [] }
    return {
      width: document.documentElement.scrollWidth,
      viewport: innerWidth,
      elements: Array.from(document.querySelectorAll('main *'))
        .filter((el) => el.getBoundingClientRect().right > innerWidth + 0.5)
        .slice(0, 6).map((el) => [el.tagName, el.getAttribute('class'), el.getBoundingClientRect().right]),
    }
  })
  expect(overflow).toEqual([])
}

for (const ru of [true, false]) {
  test('AT-217 AT-218 AT-219–222 · состав, разбор и отзыв · ' + (ru ? 'RU' : 'EN'), async ({ page, baseURL }, info) => {
    const connectionString = process.env['DATABASE_URL']
    const url = connectionString ? URL.parse(connectionString) : null
    if (
      process.env['ARCHETEST_CONTACTS_DB_TEST'] !== '1' || baseURL !== 'http://localhost:3012' || !url
      || !['localhost', '127.0.0.1'].includes(url.hostname) || !/^\/archetest_\w*test\w*_check$/.test(url.pathname)
      || !['postgresql:', 'postgres:'].includes(url.protocol) || url.search || url.hash
      || !process.env['DEV_SESSION_TOKEN']
    ) {
      test.skip(true, 'Нужен локальный сервер Archetest и отдельная тестовая база')
      return
    }
    const { Client } = await import('pg')
    const db = new Client({ connectionString })
    await db.connect()
    const id = randomUUID()
    const email = id + '@archetest.test'
    const names = ru
      ? ['Я', 'Мира', 'Лев', 'Ирина', 'Рита', 'Ваня', 'Глеб', 'Николай Александрович']
      : [
        'Me',
        'Mira Alexandra Northumberland of the Northern Lighthouse',
        'Leo',
        'Irene',
        'Rita',
        'John',
        'Glen',
        'Nick',
      ]
    const room = (n: number) => id + '-room-' + n
    const user = (n: number) => id + '-user-' + n
    const screenshot = async (label: string) =>
      page.screenshot({
        path: info.outputPath(label + '.png'),
        fullPage: true,
        style: 'nextjs-portal { display: none }',
      })
    try {
      await signInReportFixture(page, baseURL, email)
      const owner = (await db.query<{ id: string }>('SELECT id FROM "User" WHERE email=$1', [email])).rows[0].id
      const bank = (await db.query<{ id: string; options: string }>(
        'SELECT id,options FROM "QuizQuestion" WHERE active ORDER BY "sortOrder"',
      )).rows.map((q) => ({
        id: q.id,
        options: JSON.parse(q.options) as { scoring: Record<string, number> }[],
      }))
      const sheet = { traits: [], answers: Array<null>(11).fill(null), guesses: null }
      const person = { ready: true, sheet, agreed: false, review: null }
      for (const [n, name] of names.entries()) {
        if (n) {
          await db.query('INSERT INTO "User" (id,email,name,"updatedAt") VALUES ($1,$2,$3,now())', [
            user(n),
            user(n) + '@archetest.test',
            name,
          ])
          await db.query(
            'INSERT INTO "TogetherRoom" (id,"hostId","guestId",state,"expiresAt") VALUES ($1,$2,$3,$4,now()+interval \'1 day\')',
            [
              room(n),
              owner,
              user(n),
              JSON.stringify({ kind: 'friends', friend: 'live', code: '21700' + n, a: person, b: person, plan: null }),
            ],
          )
        }
        const chosen = new Map<string, number>()
        const primary = ['OBC', 'MAC', 'HUM', 'FAI', 'DIR', 'AVD', 'SZD', 'PAR'][n]
        const target = n === 0 ? 17 : 12
        const otherCodes = ru
          ? [...new Set(bank.flatMap((q) => q.options.flatMap((o) => Object.keys(o.scoring))))].filter((code) =>
            code !== primary && code !== 'KAN'
          )
          : []
        for (const code of [primary, 'KAN', ...otherCodes]) {
          let count = 0
          for (const q of bank) {
            if (chosen.has(q.id)) { continue }
            const weights = q.options.map((o) => o.scoring[code] ?? 0)
            if (Math.max(...weights) <= Math.min(...weights)) { continue }
            const prominent = code === primary || code === 'KAN'
            if (!prominent && q.options.some((o) => o.scoring[primary] || o.scoring['KAN'])) { continue }
            const high = prominent || count < (code.charCodeAt(2) + n) % 4 + 2
            chosen.set(q.id, weights.indexOf(high ? Math.max(...weights) : Math.min(...weights)))
            if (++count === target) { break }
          }
          if (code === primary || code === 'KAN') { expect(count).toBe(target) }
        }
        const session = id + '-' + n
        await db.query(
          'INSERT INTO "QuizSession" (id,"userId",seed,"answeredCount","questionBankVersion",locale,"completedAt") VALUES ($1,$2,217,$3,4,$4,now())',
          [session, n ? user(n) : owner, chosen.size, ru ? 'ru' : 'en'],
        )
        await db.query(
          `INSERT INTO "QuizAnswer" (id,"sessionId","questionIndex","questionId","selectedOption")
          SELECT $1 || '-' || idx, $1, idx-1, q, opt FROM unnest($2::text[],$3::int[]) WITH ORDINALITY AS answers(q,opt,idx)`,
          [session, [...chosen.keys()], [...chosen.values()]],
        )
      }
      await page.setViewportSize({ width: ru ? 1440 : 320, height: 900 })
      await page.emulateMedia({ colorScheme: ru ? 'dark' : 'light', reducedMotion: 'reduce' })
      await page.goto(ru ? '/ru/together' : '/en/together')
      await button(page, ru ? 'Только необходимые' : 'Necessary only').click()
      const create = button(page, ru ? 'Собрать команду' : 'Build a team')
      await expect(create).toBeVisible({ timeout: 20000 })
      await screenshot('contacts')
      await create.press('Enter')
      const dialog = page.getByRole('dialog')
      const report = page.locator('.team-report')
      for (const name of names.slice(1)) {
        await dialog.getByRole('button', { name, exact: true }).press('Space')
      }
      await dialog.getByRole('button', { name: ru ? 'Показать разбор' : 'View report' }).press('Enter')
      await expect(report.locator('.team-match')).toHaveCount(28, { timeout: 20000 })
      const series = report.locator('svg[role=group] [data-series]')
      await expect(series).toHaveCount(16)
      await button(page, ru ? 'К действиям' : 'What to try').press('Enter')
      const practices = page.locator('#team-practices')
      await expect(practices).toBeFocused()
      const perspective = practices.getByRole('combobox')
      await expect(perspective).toHaveValue('participant')
      await perspective.selectOption('psychologist')
      await expect(practices.getByRole('heading', { name: ru ? 'Встреча с посредником' : 'Facilitated meeting' }))
        .toBeVisible()
      await fits(page)
      await practices.screenshot({ path: info.outputPath('practices.png'), style: 'nextjs-portal { display: none }' })
      await practices.getByRole('button', { name: /Основание|Based on/ }).press('Enter')
      await expect(page.locator('#team-story')).toBeFocused()
      const patterns = page.locator('.team-patterns')
      await expect(patterns.locator('li')).toHaveCount(8)
      await expect(patterns).toContainText(ru ? '8 из 8' : '8 of 8')
      await expect(patterns).toContainText(ru ? 'Заметный разброс' : 'A wide range')
      await patterns.screenshot({ path: info.outputPath('patterns.png'), style: 'nextjs-portal { display: none }' })
      await page.setViewportSize({ width: 390, height: 844 })
      await fits(page)
      await page.setViewportSize({ width: ru ? 1440 : 320, height: 900 })
      await practices.getByRole('button', { name: /Выбрать пару для разбора|Choose a pair to explore/ }).press('Enter')
      const matrix = page.locator('#team-pairs')
      await expect(matrix).toBeFocused()
      if (!ru) { await matrix.locator('select').selectOption({ index: 7 }) }
      await matrix.locator('.team-match:visible').last().press('Enter')
      const detail = page.locator('#team-pair-detail')
      await expect(detail).toBeFocused()
      await expect(detail).toContainText(names[7])
      await detail.locator('summary').press('Enter')
      await expect(detail.locator('.team-mediation[open]')).toContainText(
        ru ? 'корпоративным психологом' : 'workplace psychologist',
      )
      await expect(detail.locator('.team-mediation[open]')).toContainText(ru ? 'пауза' : 'A pause')
      await fits(page)
      await matrix.screenshot({ path: info.outputPath('matrix.png'), style: 'nextjs-portal { display: none }' })
      await detail.getByRole('button', { name: ru ? 'Сравнить на графиках' : 'Compare on charts' }).click()
      await expect(series).toHaveCount(4)
      await button(page, ru ? 'Вся команда' : 'Whole team').click()
      await expect(series).toHaveCount(16)
      const highlight = report.locator('.team-key').getByRole('button', { name: names[1], exact: true })
      await highlight.press('Enter')
      await expect(report.locator('[data-series][opacity="0.15"]')).toHaveCount(14)
      await fits(page)
      await page.locator('#team-charts').screenshot({
        path: info.outputPath('graphs.png'),
        style: 'nextjs-portal { display: none }',
      })
      await highlight.press('Enter')
      await expect(report.locator('[data-series][opacity="0.15"]')).toHaveCount(0)
      await button(page, ru ? 'Контакты' : 'Contacts').click()
      await db.query('DELETE FROM "TogetherRoom" WHERE id=ANY($1::text[])', [[4, 5, 6, 7].map(room)])
      await page.reload()
      await expect(create).toBeEnabled()
      const consent = button(page, ru ? 'Только необходимые' : 'Necessary only')
      if (await consent.isVisible()) { await consent.click() }
      await create.click()
      for (const name of names.slice(1, 3)) {
        await dialog.getByRole('button', { name, exact: true }).press('Space')
      }
      await dialog.getByRole('button', { name: ru ? 'Показать разбор' : 'View report' }).press('Enter')
      await expect(report).toBeVisible({ timeout: 20000 })
      await expect(report.locator('.team-contribution')).toHaveCount(3)
      await expect(report.locator('.team-match')).toHaveCount(3)
      await expect(report.getByRole('textbox')).toHaveCount(0)
      await expect(report.locator('svg[role=group] [data-series="2"]').first()).toBeVisible()
      await expect(report.getByText(names[3], { exact: true })).toHaveCount(0)
      await button(page, ru ? 'Сохранить состав' : 'Save team').click()
      await expect(button(page, ru ? 'Забыть состав' : 'Forget team')).toBeVisible()
      const bookmark = await page.evaluate((viewer) => localStorage.getItem('archetest:teams:' + viewer), owner)
      expect(bookmark).toBe(JSON.stringify([[room(1), room(2)]]))
      // AT-227. Снимок для двух составов, переключение роли без подтверждений и неизменность закладки.
      const compare = button(page, ru ? 'Сравнить составы' : 'Compare teams')
      await compare.press('Enter')
      const panel = page.locator('.team-scenario')
      const pick = panel.getByRole('group', { name: ru ? 'Состав для сравнения' : 'Proposed team' })
      await pick.getByRole('button', { name: names[3] }).press('Space')
      const range = panel.locator('.scenario-range')
      await expect(range).toHaveCount(2)
      await expect(range.first()).not.toContainText(names[3])
      await expect(range.last()).toContainText(names[3])
      await expect(series).toHaveCount(8)
      if (ru) {
        await expect(panel.locator('.scenario-step')).toContainText('Сделать передачу работы видимой')
        await expect(panel.locator('.scenario-step')).toContainText('Я проверю исходные данные')
      }
      await panel.locator('.scenario-result').screenshot({
        path: info.outputPath('first-change.png'),
        style: 'nextjs-portal { display: none }',
      })
      await page.setViewportSize({ width: 390, height: 844 })
      await fits(page)
      await page.setViewportSize({ width: ru ? 1440 : 320, height: 900 })
      const axis = panel.getByRole('combobox', { name: ru ? 'Сравнить по шкале' : 'Compare by scale' })
      await axis.selectOption('KAN')
      await expect(panel.locator('#team-triads [data-axis=KAN]')).toHaveAttribute('aria-pressed', 'true')
      await page.evaluate(() => document.fonts.ready)
      await fits(page)
      await panel.locator('.scenario-result').screenshot({
        path: info.outputPath('what-if.png'),
        style: 'nextjs-portal { display: none }',
      })
      await panel.screenshot({ path: info.outputPath('comparison.png'), style: 'nextjs-portal { display: none }' })
      await button(page, ru ? 'Исходный состав' : 'Original team').click()
      await expect(series).toHaveCount(6)
      await button(page, ru ? 'Вариант' : 'Proposed team').click()
      await expect(series).toHaveCount(8)
      await pick.getByRole('button', { name: names[1] }).click()
      await expect(range.last()).not.toContainText(names[1])
      await expect(range.last()).toContainText(names[3])
      await expect(panel.locator('#team-triads [data-series="2"]')).toHaveCount(1)
      for (const role of (ru ? ['Напарник', 'Наставник', 'Руководитель'] : ['Partner', 'Mentor', 'Manager'])) {
        await button(page, role).press('Enter')
        await expect(panel.locator('.scenario-reading').first()).toBeVisible()
        await expect(panel.getByRole('combobox', { name: ru ? 'Второй вариант' : 'Second option' })).toHaveValue(
          room(3),
        )
        await fits(page)
      }
      await panel.getByRole('combobox', { name: ru ? 'Второй вариант' : 'Second option' }).selectOption(room(2))
      await expect(panel.locator('.scenario-result')).toContainText(names[2])
      await panel.getByRole('combobox', { name: ru ? 'Второй вариант' : 'Second option' }).selectOption(room(3))
      await expect(panel.locator('.scenario-result')).toContainText(names[3])
      await button(page, ru ? 'Наставник' : 'Mentor').click()
      await expect(panel.locator('.scenario-reading h3').first()).toBeVisible()
      await panel.locator('.scenario-result').screenshot({
        path: info.outputPath('mentor.png'),
        style: 'nextjs-portal { display: none }',
      })
      await panel.locator('.scenario-reading button').first().press('Enter')
      await expect(panel.locator('#team-charts:focus,#team-triads:focus')).toHaveCount(1)
      await button(page, ru ? 'Вернуться к сравнению' : 'Back to comparison').press('Enter')
      await expect(panel.getByRole('heading', { level: 1 })).toBeFocused()
      await button(page, ru ? 'Закрыть сравнение' : 'Close comparison').click()
      await expect(compare).toBeFocused()
      await expect(panel).toHaveCount(0)
      await expect(report.getByText(names[3], { exact: true })).toHaveCount(0)
      expect(await page.evaluate((viewer) => localStorage.getItem('archetest:teams:' + viewer), owner)).toBe(bookmark)
      await report.locator('.team-match:visible').first().press('Enter')
      await report.locator('.team-contribution button').first().press('Enter')
      await expect(page.locator('#team-charts:focus,#team-triads:focus')).toHaveCount(1)
      await page.evaluate(() => document.fonts.ready)
      await fits(page)
      await screenshot('report')
      await page.setViewportSize({ width: ru ? 320 : 1440, height: 860 })
      await fits(page)
      await screenshot('resized')
      await page.reload()
      const saved = page.locator('.team-saved button').first()
      await saved.click()
      await expect(report).toBeVisible()
      // Доступ остался, но у третьего участника больше нет измерений.
      // Одна пара должна сохраниться, а выводы на троих исчезнуть.
      await db.query('DELETE FROM "QuizSession" WHERE id=$1 AND "userId"=$2', [id + '-2', user(2)])
      await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
      await expect(report.locator('.team-match')).toHaveCount(1)
      await expect(report.locator('.team-common')).toHaveCount(0)
      await expect(report.locator('#team-practices')).toHaveCount(0)
      await expect(report.locator('svg[role=group] [data-series="2"] circle, svg[role=group] [data-series="2"] rect'))
        .toHaveCount(0)
      await page.evaluate(() => window.dispatchEvent(new Event('offline')))
      await expect(report).toHaveCount(0)
      await page.evaluate(() => window.dispatchEvent(new Event('online')))
      await expect(report.locator('.team-match')).toHaveCount(1)
      await compare.click()
      await pick.getByRole('button', { name: names[3] }).click()
      await expect(range.last()).toContainText(names[3])
      await expect(panel.locator('.scenario-result')).toContainText(ru ? 'пропуски' : 'missing')
      await db.query('DELETE FROM "TogetherRoom" WHERE id=$1', [room(2)])
      await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
      await expect(
        page.getByRole('alert').filter({
          hasText: ru ? 'Состав больше недоступен' : 'This team is no longer available',
        }),
      ).toBeVisible()
      await expect(report).toHaveCount(0)
      await expect(page.getByText(names[2], { exact: true })).toHaveCount(0)
      await button(page, ru ? 'Контакты' : 'Contacts').click()
      await expect(saved).toHaveCount(0)
      await create.click()
      await expect(report).toBeVisible()
      await expect(report.getByText(names[3], { exact: true }).first()).toBeVisible()
      await button(page, ru ? 'Сравнить коллег' : 'Compare colleagues').press('Enter')
      await expect(panel.getByRole('button', { name: ru ? 'Напарник' : 'Partner' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      await expect(panel.getByRole('combobox', { name: ru ? 'Первый вариант' : 'First option' })).toHaveCount(0)
      await expect(panel.locator('.scenario-result')).toContainText(names[3])
      await fits(page)
      await button(page, ru ? 'Закрыть сравнение' : 'Close comparison').click()
      await button(page, ru ? 'Сохранить состав' : 'Save team').click()
      await button(page, ru ? 'Забыть состав' : 'Forget team').click()
      expect(await page.evaluate((viewer) => localStorage.getItem('archetest:teams:' + viewer), owner)).toBeNull()
      await button(page, ru ? 'Контакты' : 'Contacts').click()
      await page.locator('.contact-person').filter({ hasText: names[1] }).click()
      await page.getByRole('group', { name: ru ? 'Тема разбора' : 'Report topic' }).getByRole('button', {
        name: ru ? 'Работа' : 'Work',
        exact: true,
      }).click()
      await expect(
        page.getByText(ru ? 'Что входит в сдачу работы' : 'What counts as delivery', { exact: false }).first(),
      ).toBeVisible()
      const lead = page.locator('#lead-pair')
      await button(page, ru ? 'Как работать с руководителем' : 'Working with a manager').press('Enter')
      await expect(lead).toBeFocused()
      await expect(lead.getByTestId('lead-manager')).toContainText(ru ? 'Вы' : 'You')
      await lead.getByRole('button', { name: ru ? 'Мной руководят' : 'I’m managed' }).press('Enter')
      await expect(lead.getByTestId('lead-manager')).toContainText(names[1])
      await expect(lead.getByTestId('lead-employee')).toContainText(ru ? 'Вы' : 'You')
      await lead.screenshot({ path: info.outputPath('lead.png'), style: 'nextjs-portal { display: none }' })
      await fits(page)
      await page.goto(ru ? '/ru/profile' : '/en/profile')
      const link = page.locator('.synthesis-links a[href="#work-with-me"]')
      await link.press('Enter', { timeout: 25000 })
      await expect(page.locator('#work-with-me')).toBeFocused()
      const guide = page.locator('section[aria-labelledby="work-with-me"]')
      await expect(guide.locator('.hz-quote').first()).toBeVisible()
      await guide.screenshot({ path: info.outputPath('guide.png'), style: 'nextjs-portal { display: none }' })
      await fits(page)
    } finally {
      await db.query('DELETE FROM "User" WHERE email=$1 OR id=ANY($2::text[])', [email, names.map((_, n) => user(n))])
      await db.end()
    }
  })
}
