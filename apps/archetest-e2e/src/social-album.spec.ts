/// <reference lib="dom" />

import { clickWithHydrationRetry } from '@letar/e2e-testing'
import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isLocalReportUrl, signInReportFixture, stageGuestReport } from './report-fixture'

test.use({
  trace: 'off',
  screenshot: 'off',
  video: 'off',
  reducedMotion: 'reduce',
  locale: 'ru-RU',
  actionTimeout: 15000,
})

for (const locale of ['ru', 'en'] as const) {
  const ru = locale === 'ru'
  const home = ru ? '/' : '/en'

  test('AT-207 ' + locale + ' · личный результат, редактирование и экспорт', async ({ page, baseURL }, info) => {
    test.skip(!isLocalReportUrl(baseURL), 'Только локальный синтетический стенд')
    test.setTimeout(100_000)
    await page.setViewportSize(ru ? { width: 1440, height: 1000 } : { width: 320, height: 820 })
    await page.emulateMedia({ colorScheme: ru ? 'dark' : 'light' })
    await page.addInitScript(() => {
      Object.defineProperties(navigator, {
        canShare: { value: ({ files }: ShareData) => files?.every((file) => file.type === 'image/png') },
        share: {
          value: async ({ files, ...other }: ShareData) => {
            if (document.body.dataset.share) { throw new DOMException('', 'NotAllowedError') }
            document.body.dataset.share = JSON.stringify({ names: files?.map((file) => file.name), other })
            throw new DOMException('', 'AbortError')
          },
        },
      })
    })
    await page.goto(home)
    await page.getByRole('button', { name: ru ? 'Только необходимые' : 'Necessary only', exact: true }).click()
    await stageGuestReport(page, locale)
    await page.locator('#archetest-landing a[href$="/test"]').first().click()
    await page.locator('[data-album-open]').press('Enter')
    const dialog = page.locator('.social-album')
    const picture = dialog.locator('.album-picture img')
    const confirm = dialog.getByRole('checkbox')
    const text = dialog.locator('textarea')
    const shot = async (name: string) => {
      const dir = process.env['ARCHETEST_REPORT_SCREENSHOT_DIR']
      if (dir) {
        await dialog.evaluate((node) => node.scrollIntoView({ block: 'start' }))
        await page.screenshot({ path: join(dir, info.project.name + '-' + locale + '-' + name + '.png') })
      }
    }
    await expect(picture).toBeVisible({ timeout: 20000 })
    await expect(dialog.locator('a[download]')).not.toHaveAttribute('href', /.+/)
    await expect(dialog.locator('button').filter({ hasText: 'ZIP' })).toBeDisabled()
    await shot('album')
    expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
    const original = await text.inputValue()
    const example = dialog.getByRole('button', { name: ru ? 'Мой пример' : 'My example', exact: true })
    const remove = dialog.getByRole('button', { name: ru ? 'Убрать кадр' : 'Remove frame' })
    await example.click()
    await expect(confirm).toBeDisabled()
    await text.fill('✧')
    await expect(picture).toHaveAttribute('alt', '✧')
    await remove.click()
    await dialog.locator('.album-strip button').first().click()
    await dialog.getByRole('button', { name: ru ? 'Переместить вправо' : 'Move right' }).click()
    await expect(text).toHaveValue(original)
    await remove.click()
    const strip = dialog.locator('.album-strip button')
    const count = await strip.count()
    await dialog.getByRole('button', { name: ru ? 'Обложка' : 'Cover', exact: true }).click()
    await expect(text).toHaveValue(original)
    await expect(strip).toHaveCount(count + 1)
    await strip.last().click()
    await expect(picture).toHaveAttribute('alt', /archetest\.letar\.best/)
    await remove.click()
    await dialog.getByRole('button', { name: /9∶16/ }).click()
    const long = ru
      ? 'Я проверяю каждую деталь, чтобы понять, какую деталь мы могли упустить. Иногда мне нужно больше времени, чтобы найти ответ.'
      : 'I like to go over the details to understand what I might have missed. Sometimes it takes a little longer to find the right words.'
    await text.fill(long)
    await expect(picture).toHaveAttribute('alt', long)
    await expect(picture).toHaveJSProperty('naturalHeight', 1920)
    await shot('story')
    await confirm.check()
    await dialog.getByRole('button', { name: ru ? 'Отправить PNG' : 'Share PNGs' }).click()
    await expect(dialog.getByRole('status')).toContainText(ru ? 'отменена' : 'cancelled')
    const names = Array.from({ length: count }, (_, i) => '0' + (i + 1) + '.png')
    await expect(page.locator('body')).toHaveAttribute('data-share', JSON.stringify({ names, other: {} }))
    await dialog.getByRole('button', { name: ru ? 'Отправить PNG' : 'Share PNGs' }).click()
    await expect(dialog.getByRole('status')).toContainText(ru ? 'Не получилось' : 'didn’t work')
    await expect(text).toHaveValue(long)
    const archive = page.waitForEvent('download')
    await dialog.getByRole('button', { name: /ZIP/ }).click()
    const zipped = await readFile(await (await archive).path())
    expect(zipped.toString('latin1').match(/0\d\.png/g)).toEqual([...names, ...names])
    await dialog.getByRole('button', { name: /1∶1/ }).click()
    await expect(confirm).not.toBeChecked()
    while (await strip.count() > 1) {
      await strip.first().click()
      await remove.click()
    }
    await text.fill(ru ? 'Привет!' : 'Hello!')
    await expect(picture).toHaveJSProperty('naturalHeight', 1080)
    await shot('single')
    const png = await picture.evaluate(async (node) => {
      const blob = await (await fetch(node.getAttribute('src')!)).blob()
      return await new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result).split(',')[1])
        reader.readAsDataURL(blob)
      })
    })
    await confirm.check()
    const saved = page.waitForEvent('download')
    await dialog.locator('a[download]').click()
    const download = await saved
    expect(download.suggestedFilename()).toBe('01.png')
    expect((await readFile(await download.path())).equals(Buffer.from(png, 'base64'))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-album-open]')).toBeFocused()
    if (process.env['DEV_SESSION_TOKEN'] && process.env['ARCHETEST_ALBUM_USER']) {
      await signInReportFixture(page, baseURL, process.env['ARCHETEST_ALBUM_USER'])
      await page.goto(ru ? '/profile' : '/en/profile')
      await clickWithHydrationRetry(page.locator('[data-album-open]'), { locator: dialog, state: 'visible' })
      await expect(picture).toBeVisible({ timeout: 15000 })
      await shot('profile')
      if (process.env['ARCHETEST_ALBUM_PEER']) {
        const signal = () =>
          page.evaluate(() =>
            window.dispatchEvent(
              new CustomEvent('letar:auth-session-changed:archetest', { detail: crypto.randomUUID() }),
            )
          )
        await text.fill('Моя личная фраза')
        await expect(picture).toHaveAttribute('alt', 'Моя личная фраза')
        const previous = await picture.getAttribute('src')
        await signInReportFixture(page, baseURL, process.env['ARCHETEST_ALBUM_PEER'])
        await signal()
        await expect(dialog).not.toBeVisible({ timeout: 15000 })
        expect(await page.evaluate((url) => fetch(url!).then(() => true, () => false), previous)).toBe(false)
        await page.locator('[data-album-open]').click()
        await expect(picture).toBeVisible()
        await expect(text).not.toHaveValue('Моя личная фраза')
        await page.context().clearCookies({ name: 'better-auth.session_token' })
        await signal()
        await expect(dialog).not.toBeVisible({ timeout: 15000 })
      }
    }
  })
}
