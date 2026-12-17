/// <reference lib="dom" />

import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { signInReportFixture } from './report-fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off' })

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function refresh(p: Page) {
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
}

async function open(page: Page, href: string, lang: 'ru' | 'en') {
  await page.goto(href)
  await button(page, lang === 'ru' ? 'Только необходимые' : 'Necessary only').click()
}

async function answer(p: Page, guest: boolean) {
  const choices = p.locator('div[tabindex="-1"] > button[aria-pressed]:visible')
  for (let i = 0; i < 11; i++) {
    await choices.nth(guest ? 1 : 0).click()
    await button(p, guest ? i === 10 ? 'Preview' : 'Next' : i === 10 ? 'Проверить ответы' : 'Дальше').click()
  }
  await p.getByRole('checkbox', { name: guest ? /We checked our code/ : /Мы сверили код/ }).check()
  await button(p, guest ? 'Confirm sharing' : 'Подтвердить обмен').click()
}

test('AT-158–160: повтор ссылки, потеря сети и одновременная правка', async ({ page: host, browser, baseURL }) => {
  test.skip(!process.env['DEV_SESSION_TOKEN'] || baseURL !== 'http://localhost:3012', 'Нужен локальный стенд Archetest')
  test.setTimeout(100000)
  const guest = await browser.newPage({ baseURL, locale: 'en-US', viewport: { width: 390, height: 844 } })
  const id = randomUUID()
  try {
    await signInReportFixture(host, baseURL, 'host-' + id + '@archetest.test')
    await signInReportFixture(guest, baseURL, 'guest-' + id + '@archetest.test')
    await open(host, '/ru/together', 'ru')
    await button(host, 'Коллеги').click()
    await button(host, 'Создать приглашение').click()
    const link = (await host.getByText(/http.*#join=/).first().innerText()).replace('/together', '/en/together')
    await open(guest, link, 'en')
    await button(guest, 'Decline').click()
    await expect(button(guest, 'Create invitation')).toBeVisible()
    expect(new URL(guest.url()).hash).toHaveLength(0)
    let requests = 0
    guest.on('request', (req) => {
      if (req.method() === 'POST' && new URL(req.url()).pathname === '/en/together') { requests++ }
    })
    await guest.goto(link)
    const accept = button(guest, 'Accept invitation')
    await expect(accept).toBeVisible()
    expect(new URL(guest.url()).hash).toHaveLength(0)
    expect(requests).toBe(1)
    await expect(host.getByText('Отправьте ссылку лично')).toBeVisible()
    await accept.click()
    await button(guest, 'Start questions').click()
    await refresh(host)
    await button(host, 'Перейти к вопросам').click()
    const first = guest.locator('div[tabindex="-1"] > button[aria-pressed]:visible').first()
    await first.click()
    await button(guest, 'Next').click()
    await guest.context().setOffline(true)
    await refresh(guest)
    await expect(button(guest, 'Check access')).toBeVisible()
    await expect(button(guest, 'Next')).toBeHidden()
    await guest.context().setOffline(false)
    await refresh(guest)
    await expect(guest.getByText(/2 \/ 11 ·/)).toBeVisible()
    await button(guest, 'Back').click()
    await expect(first).toHaveAttribute('aria-pressed', 'true')
    await answer(host, false)
    await expect(host.getByText('Ждём второго согласия')).toBeVisible()
    await answer(guest, true)
    await expect(guest.getByText('How you work together')).toBeVisible()
    await refresh(host)
    await button(host, 'Предложить на неделю').click()
    await button(host, 'Мне подходит').click()
    await expect(host.getByText(/Вы согласились/)).toBeVisible()
    await button(host, 'Сформулировать по-своему').click()
    const draft = host.getByRole('textbox', { name: 'Наш вариант' })
    await draft.fill('Обсудим в пятницу')
    await refresh(guest)
    await button(guest, 'Works for me').click()
    await expect(guest.getByText(/Check in together on/)).toBeVisible()
    await refresh(host)
    await expect(host.getByText('Вы оба приняли эту версию')).toBeVisible()
    await expect(draft).toHaveValue('Обсудим в пятницу')
    await expect(guest.getByText('Обсудим в пятницу')).toHaveCount(0)
    await button(host, 'Предложить этот вариант').click()
    await expect(button(host, 'Мне подходит')).toBeVisible()
    await refresh(guest)
    await expect(guest.getByText('Обсудим в пятницу')).toBeVisible()
    await expect(button(guest, 'Works for me')).toBeVisible()
    await button(host, 'Сформулировать по-своему').click()
    await draft.fill('Отменённая правка')
    await button(host, 'Отмена').click()
    await expect(draft).toHaveCount(0)
    await button(host, 'Сформулировать по-своему').click()
    await expect(draft).toHaveValue('Обсудим в пятницу')
    await draft.fill('Неотправленная правка')
    await guest.getByText('Revisit my answers').click()
    await button(guest, 'Withdraw my answers').click()
    await expect(button(guest, 'Start questions')).toBeVisible()
    await refresh(host)
    await expect(button(host, 'Перейти к вопросам')).toBeVisible()
    await expect(draft).toHaveCount(0)
    await expect(host.getByText('Обсудим в пятницу')).toHaveCount(0)
    await host.getByText('Завершить обмен и удалить данные').click()
    await button(host, 'Удалить для обоих').click()
    await expect(button(host, 'Создать приглашение')).toBeVisible()
    await refresh(guest)
    await expect(guest.getByText(/Access ended/)).toBeVisible()
  } finally {
    await guest.close()
  }
})
