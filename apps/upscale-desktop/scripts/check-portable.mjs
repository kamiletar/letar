import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'

const { version } = JSON.parse(fs.readFileSync('package.json', 'utf8'))
const name = `Upscale-8x-Portable-${version}-x64.exe`
assert(fs.existsSync(path.resolve('dist', name)), name)
const base = path.resolve('../../.claude/artifacts/upscale-portable')
fs.mkdirSync(base, { recursive: true })
const root = fs.mkdtempSync(path.join(base, 'Без установки '))
const temp = path.join(root, 'temp')
fs.mkdirSync(temp)
const exe = path.join(root, name)
fs.copyFileSync(path.resolve('dist', name), exe)
const input = path.join(root, 'моя картинка.png')
await sharp('resources/icon-128.png').resize(65, 49).toFile(input)
const child = spawn(exe, ['--remote-debugging-port=0', input], {
  env: { ...process.env, TEMP: temp, TMP: temp },
})
const exit = once(child, 'exit')
let page
try {
  for (let i = 0; i < 300 && child.exitCode === null; i++) {
    await delay(200)
    const portFile = fs.readdirSync(temp, { recursive: true })
      .find((f) => f.endsWith(path.join('profile', 'DevToolsActivePort')))
    if (!portFile) { continue }
    const [port, endpoint] = fs.readFileSync(path.join(temp, portFile), 'utf8').trim().split(/\r?\n/)
    const browser = await chromium.connectOverCDP(`ws://127.0.0.1:${port}${endpoint}`)
    const context = browser.contexts()[0]
    page = context.pages()[0] ?? await context.waitForEvent('page')
    break
  }
  assert(page, 'Нет окна с временным профилем')
  await page.getByText('моя картинка.png', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Увеличить ×8' }).click()
  await page.getByText(/Готово 1 из 1/).waitFor({ timeout: 90000 })
  const result = await sharp(path.join(root, 'output', 'моя картинка.png')).metadata()
  assert.deepEqual([result.width, result.height, result.hasAlpha], [520, 392, true])
} finally {
  await page?.evaluate(() => window.close())
  assert.equal((await exit)[0], 0)
}
assert(!fs.readdirSync(temp, { recursive: true }).some((f) => /profile|Upscale 8x\.exe/.test(f)))
console.log('Portable OK', root)
