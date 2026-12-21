/// <reference lib="dom" />

import { expect, test } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isLocalReportUrl, stageGuestReport } from './report-fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off', actionTimeout: 15000, locale: 'ru-RU' })

for (const locale of ['ru', 'en'] as const) {
  const ru = locale === 'ru'

  test('AT-209 ' + locale + ' · запись и просмотр выбранных карточек', async ({ page, baseURL }, info) => {
    test.skip(!isLocalReportUrl(baseURL), 'Только локальная вымышленная серия')
    test.setTimeout(130_000)
    await page.setViewportSize({ width: ru ? 390 : 320, height: 850 })
    await page.emulateMedia({ colorScheme: ru ? 'dark' : 'light', reducedMotion: ru ? 'no-preference' : 'reduce' })
    await page.goto(ru ? '/' : '/en')
    await page.getByRole('button', { name: ru ? 'Только необходимые' : 'Necessary only', exact: true }).click()
    await stageGuestReport(page, locale)
    await page.locator('#archetest-landing a[href$="/test"]').first().click()
    await page.locator('[data-album-open]').press('Enter')
    const dialog = page.locator('.social-album')
    const button = (name: string) => dialog.getByRole('button', { name, exact: true })
    const video = button(ru ? 'Вертикальное видео' : 'Vertical video')
    await expect(video).toBeDisabled()
    const text = dialog.locator('textarea')
    const edited = ru ? 'Когда я замолкаю, дай мне немного времени.' : 'I need a moment.'
    await text.fill(edited)
    await button(ru ? 'Переместить вправо' : 'Move right').click()
    if (ru) {
      await button('Мой пример').click()
      await text.fill(
        'После долгой встречи мне нужно немного тишины. Потом я готов вернуться к разговору и обсудить всё, что осталось непонятным.',
      )
      await dialog.getByRole('button', { name: /· Обложка$/ }).click()
    }
    if (!ru) {
      const strip = dialog.locator('.album-strip button')
      while (await strip.count() > 2) {
        await strip.last().click()
        await button('Remove frame').click()
      }
      await strip.first().click()
      await button('Remove frame').click()
    }
    await dialog.getByRole('checkbox').check()
    await video.press('Enter')
    const back = button(ru ? 'К карточкам' : 'Back to cards')
    await expect(back).toBeFocused()
    const list = dialog.getByRole('listitem')
    await expect(list.filter({ hasText: edited })).toHaveCount(1)
    if (ru) { await expect(list.last()).toContainText('А что мне стоит знать о тебе? archetest.letar.best') }
    else { await expect(list).toHaveCount(1) }
    const motion = dialog.getByRole('checkbox', { name: ru ? 'Движение панорамы' : 'Moving landscape' })
    await expect(motion).toBeChecked({ checked: ru })
    const music = dialog.getByRole('checkbox', { name: ru ? 'Музыка' : 'Music' })
    if (!ru) { await music.uncheck() }
    const start = button(ru ? 'Собрать видео' : 'Create video')
    const canvas = dialog.locator('canvas')
    if (
      !await page.evaluate(() => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream)
    ) {
      await expect(dialog.getByRole('alert')).toBeVisible()
      await back.click()
      await expect(text).toHaveValue(edited)
      return
    }
    await start.click()
    await expect(canvas).toHaveJSProperty('width', 1080)
    await button(ru ? 'Отменить сборку' : 'Cancel recording').click()
    await expect(start).toBeEnabled()
    if (!ru) {
      await page.evaluate(() => {
        const capture = HTMLCanvasElement.prototype.captureStream
        HTMLCanvasElement.prototype.captureStream = function() {
          HTMLCanvasElement.prototype.captureStream = capture
          throw new Error('Нет ресурсов')
        }
      })
      await start.click()
      await expect(dialog.getByRole('alert')).toContainText('Your cards are intact')
    }
    const began = Date.now()
    await (ru ? start : button('Retry')).click()
    const save = dialog.getByRole('link', { name: ru ? /Скачать видео/ : /Download video/ })
    await expect(save).toBeVisible({ timeout: 65000 })
    const elapsed = Date.now() - began
    const player = dialog.locator('video')
    await expect(player).toHaveJSProperty('videoWidth', 1080)
    await expect(player).toHaveJSProperty('videoHeight', 1920)
    expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
    const dir = process.env['ARCHETEST_REPORT_SCREENSHOT_DIR']
    const prefix = info.project.name + '-' + locale + '-video'
    if (dir) {
      await player.scrollIntoViewIfNeeded()
      await page.screenshot({ path: join(dir, prefix + '.png') })
    }
    await player.evaluate(async (el: HTMLVideoElement) => {
      el.muted = true
      el.playbackRate = 3
      await el.play()
    })
    await expect(player).toHaveJSProperty('ended', true, { timeout: 30000 })
    const download = page.waitForEvent('download')
    await save.click()
    const result = await download
    expect(result.suggestedFilename()).toMatch(/^archetest\.(mp4|webm)$/)
    const bytes = await readFile(await result.path())
    expect(bytes.length).toBeGreaterThan(10000)
    expect(bytes.toString('latin1')).not.toMatch(/fixture-only-|quiz_pending|\/profile|session_token/)
    if (dir) {
      await result.saveAs(join(dir, prefix + '.' + result.suggestedFilename().split('.')[1]))
      await writeFile(
        join(dir, prefix + '.json'),
        JSON.stringify({ elapsed, bytes: bytes.length, music: ru, motion: ru }),
      )
    }
    const url = await player.getAttribute('src')
    await back.click()
    await expect(video).toBeFocused()
    await expect(text).toHaveValue(edited)
    await expect.poll(() => page.evaluate((src) => fetch(src!).then(() => true, () => false), url)).toBe(false)
  })
}
