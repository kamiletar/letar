/// <reference lib="dom" />

import { expect, type Page } from '@playwright/test'
import { ILIA, MIRA, test } from './instruction-fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off', reducedMotion: 'reduce', actionTimeout: 12000 })
test.setTimeout(100000)

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const more = (page: Page) => page.getByRole('button', { name: /^(Действия|Actions) · / })
const labels = (page: Page) => page.locator('.contact-labels')
const contact = (page: Page) => page.locator('.contact-person')

async function edit(page: Page, title: string) {
  await more(page).press('Enter')
  await button(page, title).press('Enter')
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeFocused()
}

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  const dialog = page.getByRole('dialog')
  if (await dialog.count()) {
    expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBeTruthy()
  }
}

test('AT-211. Метки принадлежат одной стороне до удаления контакта', async ({ pair: { ilia, mira } }, info) => {
  // Ссылка остаётся в памяти тестовой страницы, вне системного буфера.
  await ilia.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async ({ url }: { url: string }) => sessionStorage.setItem('e2e-link', url),
    })
  })
  for (const page of [ilia, mira]) {
    const ru = page === ilia
    await page.setViewportSize({ width: ru ? 320 : 1280, height: 800 })
    await page.emulateMedia({ colorScheme: ru ? 'dark' : 'light', reducedMotion: 'reduce' })
    await page.goto(ru ? '/ru/together' : '/en/together')
    await expect(contact(page)).toHaveText(new RegExp(ru ? MIRA : ILIA), { timeout: 20000 })
    await button(page, ru ? 'Только необходимые' : 'Necessary only').click()
    await expect(labels(page)).toHaveCount(0)
  }
  await edit(ilia, 'Мои метки')
  for (const label of ['Друг', 'Коллега']) {
    await button(ilia, label).press('Space')
    await expect(button(ilia, label)).toHaveAttribute('aria-pressed', 'true')
  }
  await fits(ilia)
  await ilia.screenshot({ path: info.outputPath('labels-ru-dark-320.png') })
  await button(ilia, 'Сохранить').press('Enter')
  await expect(more(ilia)).toBeFocused()
  await ilia.reload()
  await expect(labels(ilia)).toHaveText('Друг · Коллега')
  await fits(ilia)
  await ilia.screenshot({ path: info.outputPath('contacts-ru-dark-320.png') })
  await mira.reload()
  await expect(contact(mira)).toHaveCount(1)
  await expect(labels(mira)).toHaveCount(0)
  for (const page of [ilia, mira]) {
    const ru = page === ilia
    await contact(page).press('Enter')
    const group = page.getByRole('group', { name: ru ? 'Тема разбора' : 'Report topic' })
    await expect(group.getByRole('button')).toHaveCount(5)
    await expect(page.locator('.pair-practice')).toBeVisible()
    const topic = group.getByRole('button', { name: ru ? 'Семья' : 'Work', exact: true })
    await topic.click()
    await expect(topic).toHaveAttribute('aria-pressed', 'true')
    await expect(labels(page)).toHaveCount(0)
    await button(page, ru ? 'Контакты' : 'Contacts').click()
    await expect(contact(page)).toHaveCount(1)
  }
  await expect(labels(ilia)).toHaveText('Друг · Коллега')
  await expect(labels(mira)).toHaveCount(0)
  await edit(mira, 'My labels')
  await expect(mira.getByRole('dialog').getByRole('button', { pressed: true })).toHaveCount(0)
  await button(mira, 'Family').click()
  await fits(mira)
  await mira.screenshot({ path: info.outputPath('labels-en-light-1280.png') })
  await button(mira, 'Save').click()
  await expect(labels(mira)).toHaveText('Family')
  await edit(ilia, 'Мои метки')
  await button(ilia, 'Друг').press('Space')
  await button(ilia, 'Сохранить').click()
  await expect(labels(ilia)).toHaveText('Коллега')
  await edit(ilia, 'Мои метки')
  await button(ilia, 'Снять все').click()
  await button(ilia, 'Сохранить').click()
  await expect(labels(ilia)).toHaveCount(0)
  await mira.reload()
  await expect(labels(mira)).toHaveText('Family')

  // После смены сессии из старой вкладки нельзя изменить метки нового владельца.
  await edit(ilia, 'Мои метки')
  await button(ilia, 'Друг').click()
  const original = await ilia.context().cookies()
  await ilia.context().addCookies(await mira.context().cookies())
  await button(ilia, 'Сохранить').click()
  await expect(ilia.getByText(/Аккаунт изменился/)).toBeVisible()
  await expect(contact(ilia)).toHaveCount(0)
  await mira.reload()
  await expect(labels(mira)).toHaveText('Family')
  await ilia.context().addCookies(original)
  await ilia.reload()
  await more(ilia).click()
  await button(ilia, 'Удалить контакт').click()
  await button(ilia, 'Удалить для обоих').click()
  await expect(contact(ilia)).toHaveCount(0)
  await button(ilia, 'Пригласить').click()
  await button(ilia, 'Поделиться ссылкой').click()
  await expect(ilia.getByRole('dialog')).toHaveCount(0)
  const link = await ilia.evaluate(() => sessionStorage.getItem('e2e-link'))
  if (!link || !link.includes('#join=')) { throw Error('Нет ссылки на приглашение') }
  await mira.goto('/en/together' + new URL(link).hash)
  await button(mira, 'Add and compare').click()
  await expect(mira.getByRole('group', { name: 'Report topic' })).toBeVisible()
  await button(mira, 'Contacts').click()
  await ilia.reload()
  for (const page of [ilia, mira]) {
    await expect(contact(page)).toHaveCount(1)
    await expect(labels(page)).toHaveCount(0)
  }
})
