/// <reference lib="dom" />

import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { test as pairTest } from './instruction-fixture'
import { isLocalReportUrl } from './report-fixture'
import { openGuestAlbum } from './social-guide.fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off', reducedMotion: 'reduce', actionTimeout: 15000 })

// ZIP-библиотека установлена для приложения, откуда пользователь скачивает серию.
const { unzipSync }: { unzipSync(data: Uint8Array): Record<string, Uint8Array> } = createRequire(
  resolve(__dirname, '../../archetest/package.json'),
)('fflate')

for (const locale of ['ru', 'en'] as const) {
  const ru = locale === 'ru'

  test('AT-241/242 ' + locale + ' · настройка серии и точные PNG и ZIP', async ({ page, baseURL }, info) => {
    test.skip(!isLocalReportUrl(baseURL), 'Только локальный синтетический стенд')
    test.setTimeout(120000)
    await page.setViewportSize({ width: ru ? 1440 : 320, height: ru ? 1000 : 820 })
    await page.emulateMedia({ colorScheme: ru ? 'dark' : 'light' })
    await page.addInitScript(() => {
      Object.defineProperties(navigator, {
        canShare: { configurable: true, value: ({ files }: ShareData) => files?.every((f) => f.type === 'image/png') },
        share: {
          configurable: true,
          value: async ({ files, ...other }: ShareData) => {
            document.body.dataset.share = JSON.stringify({ names: files?.map((f) => f.name), other })
            throw new DOMException('', 'AbortError')
          },
        },
      })
    })
    const dialog = await openGuestAlbum(page, baseURL, locale)
    const button = (name: string) => dialog.getByRole('button', { name, exact: true })
    const picture = dialog.locator('.album-picture img')
    const composition = dialog.locator('.album-composition > li')
    const names = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, '0') + '.png')
    const format = dialog.getByRole('group', { name: ru ? 'Формат' : 'Format' })
    const zip = button(ru ? 'Скачать серию · ZIP' : 'Download series · ZIP')
    await expect(zip).toBeEnabled()
    await expect(dialog.getByRole('checkbox')).toHaveCount(0)
    await expect(picture).toHaveJSProperty('naturalHeight', 1350)
    const count = await composition.count()
    expect(count).toBeGreaterThanOrEqual(3)
    await expect(dialog.getByRole('group', { name: ru ? 'Серии карточек' : 'Card series' }).getByRole('button'))
      .toHaveCount(4)
    const initialOrder = await composition.getByRole('button').allTextContents()
    await button(ru ? 'Следующий кадр' : 'Next card').click()
    await expect(composition.getByRole('button')).toHaveText(initialOrder)
    await button(ru ? 'Предыдущий кадр' : 'Previous card').click()
    await dialog.getByText(ru ? 'Настроить' : 'Customize', { exact: true }).click()
    const text = dialog.getByRole('textbox')
    const edited = ru
      ? 'Если мне нужна пауза, я назову время возвращения.'
      : 'If I need a break, I can say when I will be back.'
    await text.fill(edited)
    await expect(composition.first()).toContainText(edited)
    await button(ru ? 'Переместить позже' : 'Move later').click()
    await expect(composition.nth(1)).toContainText(edited)
    await button(ru ? 'Убрать кадр' : 'Remove frame').click()
    await expect(composition).toHaveCount(count - 1)
    await expect(composition.filter({ hasText: edited })).toHaveCount(0)
    const settings = dialog.locator('details.album-settings')
    // Скрытый кадр восстанавливается в том же месте с собственным текстом.
    await settings.getByRole('button', { name: initialOrder[0], exact: true }).click()
    await expect(composition.nth(1)).toContainText(edited)
    await expect(text).toHaveValue(edited)
    await format.getByRole('button', { name: /9∶16/ }).click()
    await expect(dialog.locator('.album-picture')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 })
    await expect(picture).toHaveJSProperty('naturalHeight', 1920)
    await format.getByRole('button', { name: /1∶1/ }).click()
    await expect(dialog.locator('.album-picture')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 })
    await expect(picture).toHaveJSProperty('naturalHeight', 1080)
    await expect(picture).toHaveAttribute('alt', new RegExp(edited.replace(/\.$/, '')))
    await button(ru ? 'Отправить PNG' : 'Share PNGs').click()
    await expect(dialog.getByRole('status')).toContainText(ru ? 'отменена' : 'cancelled')
    await expect(text).toHaveValue(edited)
    await expect(page.locator('body')).toHaveAttribute('data-share', JSON.stringify({ names: names(count), other: {} }))

    const single = page.waitForEvent('download')
    await dialog.getByRole('link', { name: /02\.png/ }).click()
    const png = await single
    expect(png.suggestedFilename()).toBe('02.png')
    const bytes = await readFile(await png.path())
    const previewBytes = await picture.evaluate(async (image: HTMLImageElement) => {
      const blob = await (await fetch(image.currentSrc)).blob()
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result).split(',')[1])
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
      })
    })
    expect(bytes.equals(Buffer.from(previewBytes, 'base64'))).toBe(true)
    expect(bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1080, 1080])
    const archive = page.waitForEvent('download')
    await zip.click()
    const downloaded = await archive
    expect(downloaded.suggestedFilename()).toBe('archetest.zip')
    const files = unzipSync(await readFile(await downloaded.path()))
    expect(Object.keys(files)).toEqual(names(count))
    expect(Buffer.from(files['02.png'])).toEqual(bytes)
    const dir = process.env['ARCHETEST_REPORT_SCREENSHOT_DIR']
    if (dir) { await page.screenshot({ path: join(dir, info.project.name + '-' + locale + '-album.png') }) }
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-album-open]')).toBeFocused()
  })

  test('AT-241 ' + locale + ' · портрет с добровольным добавлением графиков', async ({ page, baseURL }) => {
    test.skip(!isLocalReportUrl(baseURL), 'Только локальный синтетический стенд')
    const dialog = await openGuestAlbum(page, baseURL, locale)
    const series = dialog.getByRole('group', { name: ru ? 'Серии карточек' : 'Card series' })
    await series.getByRole('button', { name: ru ? 'Мой портрет' : 'My portrait' }).click()
    const cards = dialog.locator('.album-composition > li')
    await expect(cards.first()).toBeVisible()
    const before = await cards.count()
    await dialog.getByText(ru ? 'Настроить' : 'Customize', { exact: true }).click()
    const graphics = dialog.getByRole('group', { name: ru ? 'Графики портрета' : 'Profile graphics' })
    const scales = graphics.getByRole('button', { name: ru ? 'Шкалы профиля' : 'Profile scales' })
    const triads = graphics.getByRole('button', { name: ru ? 'Светлая и тёмная триады' : 'Light and dark triads' })
    for (const toggle of [scales, triads]) { await expect(toggle).toHaveAttribute('aria-pressed', 'false') }
    await scales.click()
    await expect.poll(() => cards.count()).toBeGreaterThan(before)
    await scales.click()
    await expect(cards).toHaveCount(before)
    await triads.click()
    await expect(cards).toHaveCount(before + 1)
    await expect(dialog.locator('.album-picture')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 })
    const picture = dialog.locator('.album-picture img')
    await expect(picture).toHaveAttribute('alt', ru ? /Тёмная триада/ : /Dark triad/)
    await expect(picture).toHaveAttribute('alt', ru ? /Светлая триада/ : /Light triad/)
    await triads.click()
    await expect(cards).toHaveCount(before)
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  })
}

pairTest('AT-242 · открытые картинки закрываются при смене аккаунта', async ({ pair: { ilia: page, mira } }) => {
  await page.goto('/guide')
  await page.getByRole('button', { name: 'Только необходимые', exact: true }).click()
  await page.locator('[data-album-open]').click()
  const dialog = page.getByRole('dialog', { name: 'Карточки инструкции' })
  await dialog.getByText('Настроить', { exact: true }).click()
  const phrase = 'Моя личная фраза'
  await dialog.getByRole('textbox').fill(phrase)
  const image = dialog.locator('.album-picture img')
  await expect(image).toHaveAttribute('alt', new RegExp(phrase))
  const previous = await image.getAttribute('src')
  await page.context().clearCookies()
  await page.context().addCookies(await mira.context().cookies())
  await page.evaluate(() =>
    window.dispatchEvent(new CustomEvent('letar:auth-session-changed:archetest', { detail: crypto.randomUUID() }))
  )
  await expect(dialog).toBeHidden({ timeout: 15000 })
  expect(await page.evaluate((src) => fetch(src!).then(() => true, () => false), previous)).toBe(false)
  await page.locator('[data-album-open]').click()
  await expect(image).toBeVisible()
  await expect(dialog).not.toContainText(phrase)
})
