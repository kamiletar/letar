import { expect, type Page } from '@playwright/test'
import { ILIA, MIRA, test } from './instruction-fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off', actionTimeout: 12000, locale: 'ru-RU' })
test.setTimeout(100000)
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const sentence = 'Мне нужно время, а после паузы я сам напишу.'
const second = 'Если я пока не знаю, что чувствую, я так и скажу.'
const silence = 'Пожалуйста, оставь меня в тишине. Я сам дам знак.'

async function share(page: Page) {
  await button(page, 'Предпросмотр').click()
  await page.getByLabel('Кому открыть').selectOption({ index: 1 })
  await page.getByRole('button', { name: /Открыть выбранный текст|Заменить открытый текст/ }).click()
  await expect(page.locator('#my-instruction')).toContainText('Доступ открыт')
  await button(page, 'К правкам').click()
}

async function revoke(page: Page) {
  await page.locator('.instruction-grants summary').click()
  await page.getByRole('button', { name: /Отозвать доступ/ }).click()
  await expect(page.locator('#my-instruction')).toContainText('Доступ отозван')
}

async function compare(page: Page, english = false, cookies = false) {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto(english ? '/en/together' : '/ru/together')
  if (cookies) { await button(page, english ? 'Necessary only' : 'Только необходимые').click() }
  await button(page, english ? ILIA + ' Compare profiles' : MIRA + ' Сравнить профили').click()
  await expect(page.locator('.pair-report')).toBeVisible()
}

test('AT-189 · открытая вкладка получает закреплённый текст, отзыв оставляет обычный разбор', async ({ pair: { ilia, mira } }) => {
  const reader = mira.locator('[data-instruction-shared]')
  await compare(mira, true, true)
  await expect(mira.locator('.pair-practice')).toBeVisible()
  await open(ilia, true)
  await write(ilia, silence)
  await expect(ilia.locator('#my-instruction')).toContainText('Версия сохранена')
  await expect(reader).toHaveCount(0)
  await share(ilia)
  await expect(reader).toContainText(silence, { timeout: 16000 })
  await write(ilia, second)
  await expect(ilia.locator('#my-instruction')).toContainText('Версия сохранена')
  await mira.reload()
  await expect(reader).toContainText(silence, { timeout: 16000 })
  await expect(mira.locator('body')).not.toContainText(second)
  await share(ilia)
  await expect(reader).toContainText(second, { timeout: 16000 })
  await expect(mira.locator('body')).not.toContainText(silence)
  await mira.context().setOffline(true)
  await expect(reader).toHaveCount(0)
  await mira.context().setOffline(false)
  await expect(reader).toContainText(second, { timeout: 16000 })
  await revoke(ilia)
  await expect(reader).toHaveCount(0, { timeout: 16000 })
  await expect(mira.locator('.pair-practice')).toBeVisible()
  await expect(mira.locator('body')).not.toContainText(second)
})

async function open(page: Page, cookies = false) {
  await page.goto('/ru/profile')
  if (cookies) { await button(page, 'Только необходимые').click() }
  await page.getByRole('navigation', { name: 'Разделы профиля' }).getByRole('link', { name: 'Близким' }).click()
  await button(page, 'Составить инструкцию').click()
  await expect(page.locator('[data-line="reply"]').getByRole('button', { name: 'Изменить' })).toBeEnabled()
}
async function write(page: Page, value: string) {
  await page.locator('[data-line="reply"]').getByRole('button', { name: 'Изменить' }).click()
  await page.locator('#my-instruction textarea').fill(value)
  await button(page, 'Готово').click()
  await button(page, 'Сохранить версию').click()
}

test('AT-190 · два автора, смена темы, согласие и отзыв в обе стороны', async ({ pair: { ilia, mira } }, info) => {
  const author = await ilia.context().newPage()
  const peer = await mira.context().newPage()
  await open(ilia, true)
  await open(mira, true)
  await write(ilia, silence)
  await write(mira, sentence)
  await compare(author)
  await compare(peer, true)
  const user = author.locator('[data-instruction-shared]')
  const partner = peer.locator('[data-instruction-shared]')
  await expect(author.locator('.pair-practice')).toBeVisible()
  await share(ilia)
  await expect(user.locator('[data-author="mine"] blockquote')).toHaveText(silence, { timeout: 16000 })
  await expect(user.locator('[data-author="theirs"]')).toHaveCount(0)
  await expect(partner.locator('[data-author="theirs"] blockquote')).toHaveText(silence, { timeout: 16000 })
  await share(mira)
  await expect(partner.locator('[data-author="mine"] blockquote')).toHaveText(sentence, { timeout: 16000 })
  await expect(user.locator('[data-author="theirs"] blockquote')).toHaveText(sentence, { timeout: 16000 })
  await expect(author.locator('.pair-reminders,.pair-practice')).toHaveCount(0)
  await user.scrollIntoViewIfNeeded()
  await user.screenshot({ path: info.outputPath('author-ru-360.png') })
  await button(author, 'Принять предложение').click()
  await expect(user).toContainText('Только вы приняли предложение.')
  await button(peer, 'Accept proposal').click()
  await expect(partner).toContainText('You both agreed.')
  await expect(user).toContainText('Вы оба согласились.', { timeout: 15000 })
  for (const name of ['Работа', 'В паре', 'Семья', 'Быт', 'Общение']) {
    await author.getByRole('group', { name: 'Тема разбора' }).getByRole('button', { name, exact: true }).press('Enter')
    await expect(user).toContainText(name === 'Общение' ? 'Вы оба согласились.' : 'Пока это только предложение.')
    await expect(user).toContainText(silence)
    await expect(user).toContainText(sentence)
    await expect(author.locator('#charts')).toBeVisible()
    expect(await author.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  }
  await button(peer, 'Withdraw consent').click()
  await expect(user).toContainText('Только вы приняли предложение.', { timeout: 15000 })
  await revoke(ilia)
  await expect(partner.locator('[data-author="theirs"]')).toHaveCount(0, { timeout: 15000 })
  await expect(partner).toContainText('This is only a proposal.')
  await expect(user.locator('[data-author="theirs"] blockquote')).toHaveText(sentence, { timeout: 15000 })
  await expect(user.locator('[data-author="mine"]')).toHaveCount(0)
  await revoke(mira)
  await expect(user).toHaveCount(0, { timeout: 15000 })
  await expect(author.locator('.pair-practice')).toBeVisible()
  await expect(peer.locator('.pair-practice')).toBeVisible()
})

test('AT-188 · редакции, конкурирующие вкладки, ошибка сети и удаление', async ({ pair }) => {
  const { ilia } = pair
  const next = await ilia.context().newPage()
  await open(ilia, true)
  await open(next)
  await ilia.locator('[data-line="meaning"]').getByRole('button', { name: 'Не про меня' }).click()
  await write(ilia, sentence)
  await expect(ilia.locator('#my-instruction')).toContainText('Версия сохранена')
  await write(next, second)
  await expect(next.locator('#my-instruction')).toContainText('другой вкладке')
  await expect(next.locator('[data-line="reply"]')).toContainText(second)
  await button(next, 'Загрузить последнюю').click()
  await expect(next.locator('[data-line="reply"]')).toContainText(sentence)
  await expect(next.locator('[data-line="meaning"]')).toContainText('Отклонено')
  await next.close()
  await open(ilia)
  await expect(ilia.locator('[data-line="reply"]')).toContainText(sentence)
  await ilia.route('**/profile', (route) => route.request().method() === 'POST' ? route.abort() : route.continue())
  await write(ilia, second)
  await expect(ilia.locator('#my-instruction')).toContainText('Не удалось')
  await expect(ilia.locator('[data-line="reply"]')).toContainText(second)
  await ilia.unroute('**/profile')
  await button(ilia, 'Сохранить версию').click()
  await expect(ilia.locator('#my-instruction')).toContainText('Версия сохранена')
  await ilia.locator('.instruction-history summary').click()
  await button(ilia, 'Восстановить').last().click()
  await expect(ilia.locator('[data-line="reply"]')).toContainText(sentence)
  await button(ilia, 'Удалить версии').click()
  await button(ilia, 'Да, удалить').click()
  await expect(ilia.locator('#my-instruction')).toContainText('Версии удалены')
  await open(ilia)
  await expect(ilia.locator('#my-instruction')).not.toContainText(sentence)
  await expect(ilia.locator('#my-instruction')).not.toContainText(second)
})
