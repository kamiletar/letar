/// <reference lib="dom" />
import { expect, test } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isLocalReportUrl } from './report-fixture'
import { openGuestAlbum } from './social-guide.fixture'

test.use({ trace: 'off', screenshot: 'off', video: 'off', actionTimeout: 15000 })

for (const locale of ['ru', 'en'] as const) {
  const ru = locale === 'ru'

  test('AT-242 ' + locale + ' · запись выбранных карточек, отмена и видеофайл', async ({ page, baseURL }, info) => {
    test.skip(!isLocalReportUrl(baseURL), 'Только локальная вымышленная серия')
    test.setTimeout(130000)
    await page.setViewportSize({ width: ru ? 390 : 320, height: 850 })
    await page.emulateMedia({ colorScheme: ru ? 'dark' : 'light', reducedMotion: ru ? 'no-preference' : 'reduce' })
    const dialog = await openGuestAlbum(page, baseURL, locale)
    const button = (name: string) => dialog.getByRole('button', { name, exact: true })
    const video = button(ru ? 'Вертикальное видео' : 'Vertical video')
    await expect(video).toBeEnabled()
    await dialog.getByText(ru ? 'Настроить' : 'Customize', { exact: true }).click()
    const cards = dialog.locator('.album-composition > li')
    const remove = button(ru ? 'Убрать кадр' : 'Remove frame')
    const count = await cards.count()
    expect(count).toBeGreaterThanOrEqual(3)
    for (let remaining = count; remaining > 2; remaining--) {
      await cards.last().getByRole('button').click()
      await remove.click()
      await expect(cards).toHaveCount(remaining - 1)
    }
    await cards.first().getByRole('button').click()
    const text = dialog.getByRole('textbox')
    const edited = ru ? 'Когда я замолкаю, дай мне минуту.' : 'When I go quiet, give me a moment.'
    await text.fill(edited)
    await button(ru ? 'Переместить позже' : 'Move later').click()
    await expect(cards.last()).toContainText(edited)
    if (!ru) {
      await cards.first().getByRole('button').click()
      await remove.click()
      await expect(cards).toHaveCount(1)
    }
    const order = await cards.evaluateAll((items) =>
      items.map((item) => [item.querySelector('button')?.textContent, item.querySelector('p')?.textContent].join(' '))
    )
    await expect(video).toBeEnabled()
    await video.press('Enter')
    const back = button(ru ? 'К карточкам' : 'Back to cards')
    await expect(back).toBeFocused()
    await expect(dialog.locator('.album-script > li')).toHaveText(order)
    const motion = dialog.getByRole('checkbox', { name: ru ? 'Движение панорамы' : 'Moving landscape' })
    await expect(motion).toBeChecked({ checked: ru })
    const music = dialog.getByRole('checkbox', { name: ru ? 'Музыка' : 'Music' })
    if (!ru) { await music.uncheck() }
    const start = button(ru ? 'Собрать видео' : 'Create video')
    if (
      !await page.evaluate(() => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream)
    ) {
      await expect(dialog.getByRole('alert')).toContainText(ru ? 'не поддерживает' : 'unavailable')
      await back.click()
      await expect(text).toHaveValue(edited)
      return
    }
    await start.click()
    const canvas = dialog.locator('canvas')
    await expect(canvas).toHaveJSProperty('width', 1080)
    await button(ru ? 'Отменить сборку' : 'Cancel recording').click()
    await expect(start).toBeEnabled()
    await expect(dialog.locator('.album-script > li')).toHaveText(order)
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
    const player = dialog.locator('video')
    await expect(player).toHaveJSProperty('videoWidth', 1080)
    await expect(player).toHaveJSProperty('videoHeight', 1920)
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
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
    const pending = page.waitForEvent('download')
    await save.click()
    const file = await pending
    expect(file.suggestedFilename()).toMatch(/^archetest\.(mp4|webm)$/)
    const bytes = await readFile(await file.path())
    expect(bytes.length).toBeGreaterThan(10000)
    if (file.suggestedFilename().endsWith('.mp4')) { expect(bytes.toString('ascii', 4, 8)).toBe('ftyp') }
    else { expect(bytes.subarray(0, 4).toString('hex')).toBe('1a45dfa3') }
    expect(bytes.toString('latin1')).not.toMatch(/fixture-only-|quiz_pending|\/profile|session_token/)
    if (dir) {
      await file.saveAs(join(dir, prefix + '.' + file.suggestedFilename().split('.')[1]))
      await writeFile(
        join(dir, prefix + '.json'),
        JSON.stringify({ elapsed: Date.now() - began, bytes: bytes.length, music: ru, motion: ru }),
      )
    }
    const url = await player.getAttribute('src')
    await back.click()
    await expect(video).toBeFocused()
    await expect(text).toHaveValue(edited)
    await expect.poll(() => page.evaluate((src) => fetch(src!).then(() => true, () => false), url)).toBe(false)
  })
}
