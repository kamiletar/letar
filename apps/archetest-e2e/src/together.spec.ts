/// <reference lib="dom" />

import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { signInReportFixture } from './report-fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off', actionTimeout: 15000 })

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const report = (p: Page) => p.getByRole('heading', { name: /^(Как нам вместе · Вы и |Better together · You and )/ })
const actions = (p: Page) => p.getByRole('button', { name: /^(Действия|Actions) · / })
async function refresh(p: Page) {
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
}

async function open(page: Page, href: string, lang: 'ru' | 'en') {
  await page.goto(href)
  // Ждём первого ответа приложения. До гидратации кнопка cookie уже отрисована,
  // но клик по ней может не изменить настройки и баннер закроет приглашение.
  await expect(page.locator('.together h1')).toBeVisible({ timeout: 20000 })
  const cookies = button(page, lang === 'ru' ? 'Только необходимые' : 'Necessary only')
  await cookies.click()
  await expect(cookies).toHaveCount(0)
}

// Не помещаем ссылку в системный буфер или настоящее приложение для отправки.
async function interceptShare(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async ({ url }: { url: string }) => {
        sessionStorage.setItem('e2e-link', url)
      },
    })
  })
}

async function invite(page: Page, mode: 'ongoing' | 'temporary' | 'replace' = 'ongoing') {
  await page.evaluate(() => sessionStorage.removeItem('e2e-link'))
  await button(page, mode === 'replace' ? 'Заменить ссылку' : 'Пригласить').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  if (mode === 'temporary') {
    await dialog.getByRole('button', { name: 'Ограничить обмен 30 днями' }).click()
    await expect(dialog.getByText(/30 дней с создания ссылки/)).toBeVisible()
  }
  await dialog.getByRole('button', { name: 'Поделиться ссылкой' }).click()
  await expect(dialog).toHaveCount(0)
  const url = await page.evaluate(() => sessionStorage.getItem('e2e-link'))
  if (!url || !url.includes('#join=')) { throw Error('Нет ссылки для личной отправки') }
  return new URL('/en/together' + new URL(url).hash, url).href
}

async function removeContact(page: Page) {
  await actions(page).click()
  await button(page, 'Удалить контакт').click()
  await button(page, 'Удалить для обоих').click()
  await expect(button(page, 'Пригласить')).toBeVisible()
  await expect(actions(page)).toHaveCount(0)
}

test.beforeEach(async ({ baseURL }) => {
  test.skip(!process.env['DEV_SESSION_TOKEN'] || baseURL !== 'http://localhost:3012', 'Нужен локальный стенд Archetest')
  test.setTimeout(100000)
})

test('AT-210: замена, отказ, повтор ссылки, временный обмен, потеря сети и отзыв', async ({ page: host, browser, baseURL }) => {
  const guest = await browser.newPage({ baseURL, locale: 'en-US', viewport: { width: 320, height: 760 } })
  const id = randomUUID()
  try {
    await signInReportFixture(host, baseURL, 'host-' + id + '@archetest.test')
    await signInReportFixture(guest, baseURL, 'guest-' + id + '@archetest.test')
    await interceptShare(host)
    await open(host, '/ru/together', 'ru')
    const first = await invite(host, 'temporary')
    const link = await invite(host, 'replace')
    await open(guest, first, 'en')
    await expect(guest.getByRole('heading', { name: 'Invitation unavailable' })).toBeVisible()
    await guest.goto(link)
    await expect(guest.getByText(/Sharing ends on/)).toBeVisible()
    await button(guest, 'Decline').click()
    await expect(button(guest, 'Invite')).toBeVisible()
    expect(new URL(guest.url()).hash).toHaveLength(0)
    await guest.goto(link)
    const accept = button(guest, 'Add and compare')
    await expect(accept).toBeVisible()
    expect(new URL(guest.url()).hash).toHaveLength(0)
    expect(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
    await accept.click()
    await expect(report(guest)).toBeVisible()
    await expect(guest.getByRole('link', { name: 'Continue the main test' })).toBeVisible()
    await expect(host.getByRole('button', { name: /Сравнение до/ })).toBeVisible({ timeout: 20000 })
    await host.getByRole('button', { name: /Сравнение до/ }).click()
    await expect(report(host)).toBeVisible()
    await expect(button(host, 'Перейти к вопросам')).toHaveCount(0)
    await guest.context().setOffline(true)
    await refresh(guest)
    await expect(button(guest, 'Check access')).toBeVisible()
    await expect(report(guest)).toHaveCount(0)
    await guest.context().setOffline(false)
    await refresh(guest)
    await expect(report(guest)).toBeVisible()
    await removeContact(host)
    await refresh(guest)
    await expect(guest.getByText(/Access ended/)).toBeVisible()
    await expect(report(guest)).toHaveCount(0)
  } finally {
    await guest.close()
  }
})

test('AT-210: переход с приглашения в отчёт, одна строка и личные темы с двух сторон', async ({ page: host, browser, baseURL }) => {
  const guest = await browser.newPage({ baseURL, locale: 'en-US', viewport: { width: 390, height: 844 } })
  const id = randomUUID()
  try {
    await signInReportFixture(host, baseURL, 'sender-' + id + '@archetest.test')
    await signInReportFixture(guest, baseURL, 'receiver-' + id + '@archetest.test')
    await interceptShare(host)
    await open(host, '/ru/together', 'ru')
    const link = await invite(host)
    await open(guest, link, 'en')
    await button(guest, 'Add and compare').click()
    await expect(report(guest)).toBeVisible()
    await refresh(host)
    const row = host.getByRole('button', { name: /Сравнить профили/ })
    await expect(row).toHaveCount(1)
    await row.press('Enter')
    await expect(report(host)).toBeVisible()
    const topic = host.getByRole('group', { name: 'Тема разбора' })
    await expect(topic.getByRole('button')).toHaveCount(5)
    await topic.getByRole('button', { name: 'В паре' }).click()
    await expect(button(guest, 'Communication')).toHaveAttribute('aria-pressed', 'true')
    await expect(button(guest, 'Start questions')).toHaveCount(0)
    await host.reload()
    await expect(button(host, 'В паре')).toHaveAttribute('aria-pressed', 'true')
    await host.getByRole('link', { name: 'Контакты', exact: true }).click()
    const again = await invite(host)
    await guest.goto(again)
    await button(guest, 'Add and compare').click()
    await expect(report(guest)).toBeVisible()
    await refresh(host)
    await expect(button(host, 'Отозвать')).toHaveCount(0)
    await expect(row).toHaveCount(1)
    await row.click()
    await expect(button(host, 'В паре')).toHaveAttribute('aria-pressed', 'true')
    await removeContact(host)
    await refresh(guest)
    await expect(report(guest)).toHaveCount(0)
    await guest.goto(link)
    await expect(guest.getByRole('heading', { name: 'Invitation unavailable' })).toBeVisible()
  } finally {
    await guest.close()
  }
})

test('AT-210: прежние сравнения, уведомление о запросе, выбор доступного отчёта и полное удаление', async ({ page: host, browser, baseURL }) => {
  const connectionString = process.env['DATABASE_URL']
  const dbUrl = connectionString && URL.parse(connectionString)
  if (
    process.env['ARCHETEST_CONTACTS_DB_TEST'] !== '1' || !dbUrl || !['localhost', '127.0.0.1'].includes(dbUrl.hostname)
    || !/^\/[\w-]*test[\w-]*$/i.test(dbUrl.pathname) || dbUrl.search
  ) {
    test.skip(true, 'Прежние обмены создаются только на выделенной тестовой базе localhost')
    return
  }
  const { Client } = await import('pg')
  const db = new Client({ connectionString })
  const guest = await browser.newPage({ baseURL, locale: 'en-US', viewport: { width: 390, height: 844 } })
  const prefix = randomUUID()
  const emailA = prefix + '-host@archetest.test'
  const emailB = prefix + '-guest@archetest.test'
  const history = [randomUUID(), randomUUID()]
  const person = {
    sheet: { traits: [], answers: [0, ...Array(10).fill(null)], guesses: null },
    ready: true,
    agreed: false,
    review: null,
  }
  try {
    await db.connect()
    await signInReportFixture(host, baseURL, emailA)
    await signInReportFixture(guest, baseURL, emailB)
    // У самой долгой старой связи нет разрешения на профили. В рабочей сохранены ответы.
    for (const [i, id] of history.entries()) {
      const state = JSON.stringify({
        kind: i ? 'work' : 'home',
        code: i ? '621001' : '621002',
        a: person,
        b: person,
        plan: null,
      })
      const { rowCount } = await db.query(
        `INSERT INTO "TogetherRoom" (id,"hostId","guestId",state,"expiresAt")
           SELECT $1, a.id, b.id, $2, now()+($3::int * interval '1 day')
           FROM "User" a, "User" b WHERE a.email=$4 AND b.email=$5`,
        [id, state, 29 - i, emailA, emailB],
      )
      expect(rowCount).toBe(1)
    }
    await open(host, '/ru/together', 'ru')
    await open(guest, '/en/together', 'en')
    await expect(guest.getByRole('button', { name: /Open exchange/ })).toHaveCount(1)
    await actions(guest).click()
    await guest.getByRole('button', { name: /Colleagues · 621001/ }).click()
    await expect(report(guest)).toHaveCount(0)
    await button(guest, 'Request profile sharing').click()
    await expect(guest.getByText('You agreed. Waiting for your colleague.')).toBeVisible()
    expect(await (await host.request.get('/api/contacts/notifications')).json()).toEqual({ count: 1 })
    await refresh(host)
    await host.getByRole('link', { name: 'Контакты (1)' }).click({ timeout: 15000 })
    await host.getByRole('button', { name: /Коллега предложил сравнить профили/ }).click()
    await button(host, 'Подтвердить обмен профилями').click()
    await expect(report(host)).toBeVisible()
    await button(host, 'Семья').click()
    await refresh(guest)
    await expect(button(guest, 'Communication')).toHaveAttribute('aria-pressed', 'true')
    await button(host, 'Контакты').click()
    await host.getByRole('button', { name: /Сравнение до/ }).click()
    await expect(report(host)).toBeVisible()
    await expect(button(host, 'Семья')).toHaveAttribute('aria-pressed', 'true')
    await host.getByText('Прежние договорённости и ответы').click()
    await expect(host.getByText(/Собеседник ·/).first()).toBeVisible()
    await button(host, 'Закрыть обмен в рабочем отчёте').click()
    await expect(report(host)).toHaveCount(0)
    await refresh(guest)
    await expect(report(guest)).toHaveCount(0)
    await removeContact(host)
    expect((await db.query('SELECT id FROM "TogetherRoom" WHERE id = ANY($1::text[])', [history])).rowCount).toBe(0)
  } finally {
    await guest.close()
    try {
      await db.query('DELETE FROM "User" WHERE email IN ($1, $2)', [emailA, emailB])
    } finally {
      await db.end()
    }
  }
})
