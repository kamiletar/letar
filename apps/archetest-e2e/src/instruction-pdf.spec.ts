/// <reference lib="dom" />

import { expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { ILIA, MIRA, test } from './instruction-fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off', actionTimeout: 12000, locale: 'ru-RU' })
test.setTimeout(120000)

const third = 'Third Synthetic Reader'
const hidden = 'PRIVATE191'
const brief = ['Когда мне трудно подобрать слова, я беру паузу. Я напишу после обеда.']
const long = Array.from(
  { length: 6 },
  (_, i) =>
    'Paragraph ' + (i + 1) + '. '
    + 'If I need time to think, I will tell you when I can come back to the conversation. '.repeat(7).trim(),
)
const rows = ['observation', 'meaning', 'help', 'avoid', 'reply', 'own-step']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const grants = (page: Page) => page.locator('.instruction-grants')
const grant = (page: Page, name: string) => grants(page).getByRole('group', { name, exact: true })
const portal = (page: Page) => page.locator('body > [data-instruction-print]')

async function publish(page: Page, ru: boolean, contact: string, lines: string[], cookies: boolean) {
  await page.setViewportSize({ width: ru ? 320 : 1340, height: 850 })
  await page.emulateMedia({ colorScheme: ru ? 'dark' : 'light', reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    window.print = () => {
      window.dispatchEvent(new Event('beforeprint'))
    }
  })
  await page.goto(ru ? '/ru/profile' : '/en/profile')
  if (cookies) { await button(page, ru ? 'Только необходимые' : 'Necessary only').click() }
  const sections = page.getByRole('navigation', { name: ru ? 'Разделы профиля' : 'Profile sections' })
  await sections.getByRole('link', { name: ru ? 'Близким' : 'For others' }).click()
  await button(page, ru ? 'Составить инструкцию' : 'Write my guide').click()
  const preview = button(page, ru ? 'Предпросмотр' : 'Preview')
  const editor = page.locator('#my-instruction')
  await expect(preview).toBeDisabled()
  await expect(editor.getByRole('button', { name: /PDF/ })).toHaveCount(0)
  for (const [i, text] of (ru ? [...lines, hidden] : lines).entries()) {
    const row = editor.locator('[data-line="' + rows[i] + '"]')
    await row.getByRole('button', { name: ru ? 'Изменить' : 'Edit' }).click()
    await row.locator('textarea').fill(text)
    await button(page, ru ? 'Готово' : 'Done').click()
    if (text === hidden) { await row.getByRole('button', { name: 'Выбрано' }).click() }
  }
  await preview.click()
  await expect(editor.locator('[data-instruction-reader] p')).toHaveText(lines)
  await button(page, ru ? 'Сохранить версию' : 'Save version').click()
  const select = editor.getByRole('combobox')
  const room = await select.locator('option').filter({ hasText: contact }).getAttribute('value')
  await select.selectOption(room!)
  await button(page, (ru ? 'Открыть выбранный текст' : 'Share selected text') + ' · ' + contact).click()
  await expect(editor).toContainText(ru ? 'Доступ открыт' : 'Access granted')
  await button(page, ru ? 'К правкам' : 'Back to editing').click()
  await grants(page).locator('summary').press('Enter')
  await expect(grant(page, contact).locator('p.hz-copy')).toHaveText(lines)
  expect(await editor.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  return room!
}

async function checkPdf(buffer: Buffer, expected: string[]) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = getDocument({ data: Uint8Array.from(buffer), useSystemFonts: false })
  try {
    const doc = await task.promise
    const metadata = await doc.getMetadata()
    expect(metadata.info).toMatchObject({ Title: 'Archetest-Guide' })
    expect(JSON.stringify(metadata)).not.toContain(hidden)
    if (expected.length === 1) { expect(doc.numPages).toBe(1) }
    else { expect(doc.numPages).toBeGreaterThan(1) }
    const pages: string[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      expect(await page.getAnnotations()).toHaveLength(0)
      const content = await page.getTextContent()
      const text = content.items.map((item) => 'str' in item ? item.str : '').join('')
      expect(text.trim()).not.toBe('')
      pages.push(text)
    }
    expect(pages.join('').replace(/\s/g, '')).toBe(expected.join('').replace(/\s/g, ''))
  } finally {
    await task.destroy()
  }
}

async function print(page: Page, contact: string, lines: string[], path?: string) {
  const trigger = grant(page, contact).getByRole('button', { name: /PDF/ })
  const title = await page.title()
  const theme = await page.locator('html').getAttribute('class')
  await expect(trigger).toHaveAccessibleDescription(/копии|copies/)
  await expect(trigger).toHaveAttribute('aria-busy', 'false')
  await trigger.press('Enter')
  await expect(portal(page).locator('p')).toHaveText(lines)
  await expect(page).toHaveTitle('Archetest-Guide')
  if (path) {
    const pdf = await page.pdf({
      path,
      format: 'A4',
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: true,
    })
    await checkPdf(pdf, lines)
  } else {
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  }
  await expect(portal(page)).toHaveCount(0)
  await expect(page).toHaveTitle(title)
  await expect(page.locator('html')).toHaveClass(theme!)
  await expect(trigger).toBeFocused()
}

test(
  'AT-191 · изоляция двух адресатов, отмена, отзыв из другой вкладки и обычная печать',
  async ({ pair, browserName }, info) => {
    test.skip(browserName !== 'chromium', 'Физический PDF через Chromium')
    const { ilia, mira } = pair
    await publish(mira, false, ILIA, [hidden + '-incoming'], true)
    const room = await publish(ilia, true, MIRA, brief, true)
    await expect(ilia.locator('html')).toHaveClass(/\bdark\b/)
    await print(ilia, MIRA, brief)
    await print(ilia, MIRA, brief, info.outputPath('ru-brief.pdf'))

    // Фикстура pair уже проверила выделенную локальную БД. Берём только её уникальную пару.
    const { Client } = await import('pg')
    const db = new Client({ connectionString: process.env['DATABASE_URL'], connectionTimeoutMillis: 5000 })
    const id = randomUUID()
    const email = 'at191-' + id + '@archetest.test'
    await db.connect().catch(() => {
      throw new Error('Не удалось открыть тестовую БД')
    })
    try {
      await db.query('INSERT INTO "User" (id,name,email,"updatedAt") VALUES ($1,$2,$3,now())', [id, third, email])
      const inserted = await db.query(
        `INSERT INTO "TogetherRoom" (id, "hostId", "guestId", state, "expiresAt")
       SELECT $1, r."hostId", $1, replace(r.state, '187001', '191002'), r."expiresAt"
       FROM "TogetherRoom" r JOIN "User" u ON u.id = r."hostId"
       WHERE r.id = $2 AND u.email = $3`,
        [id, room, 'at187-' + room + '-ilia@archetest.test'],
      )
      expect(inserted.rowCount).toBe(1)
      const next = await ilia.context().newPage()
      await publish(next, false, third, long, false)
      await expect(next.locator('html')).toHaveClass(/\blight\b/)
      await print(next, third, long, info.outputPath('en-long.pdf'))
      await print(next, MIRA, brief, info.outputPath('en-switched.pdf'))
      await grant(ilia, MIRA).getByRole('button', { name: /Отозвать доступ/ }).click()
      await expect(grants(ilia)).toHaveCount(0)
      await grant(next, MIRA).getByRole('button', { name: /PDF/ }).click()
      await expect(grant(next, MIRA).getByRole('status')).toContainText('Could not verify access')
      await expect(portal(next)).toHaveCount(0)
      await next.evaluate(() => window.print())
      await expect(next.locator('[data-print-active]')).toHaveAttribute('data-result-report', '')
      await next.pdf({ path: info.outputPath('en-report.pdf'), format: 'A4', preferCSSPageSize: true })
      await expect(next.locator('[data-print-active]')).toHaveCount(0)
    } finally {
      await db.query('DELETE FROM "User" WHERE id=$1 AND email=$2', [id, email]).finally(() => db.end())
    }
  },
)
