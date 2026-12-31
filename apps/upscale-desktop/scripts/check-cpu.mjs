import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron } from 'playwright'
import sharp from 'sharp'

const packaged = path.resolve('dist/win-unpacked')
const root = fs.mkdtempSync(path.resolve('../../.claude/artifacts/upscale-cpu/проверка-'))
const inputs = ['стоп.png', 'битый.jpg', 'один.jpg', 'два.webp', 'три.png'].map((f) => path.join(root, f))
async function check() {
  const files = fs.readdirSync(path.join(packaged, 'resources/realesrgan'))
  assert(files.includes('upscale-cpu.exe') && !files.some((x) => x.includes('vulkan')))
  await sharp('resources/icon-128.png').resize(256, 191).toFile(inputs[0])
  fs.writeFileSync(inputs[1], 'bad')
  for (const p of inputs.slice(2)) { await sharp('resources/icon-128.png').resize(65, 49).toFile(p) }
  const app = await _electron.launch({
    executablePath: path.join(packaged, 'Upscale 8x.exe'),
    args: ['--user-data-dir=' + path.join(root, 'profile'), ...inputs],
  })
  try {
    const w = await app.firstWindow()
    w.setDefaultTimeout(45000)
    await w.getByText('стоп.png', { exact: true }).waitFor()
    const start = w.getByRole('button', { name: 'Увеличить ×8' })
    await start.click()
    await w.getByText('Увеличение ×4', { exact: true }).waitFor()
    await w.getByRole('button', { name: 'Остановить' }).click()
    await w.getByText('Остановлено', { exact: true }).waitFor()
    assert.equal(fs.readdirSync(path.join(root, 'output')).length, 0)
    await start.click()
    await w.getByText(/Готово 4 из 5/).waitFor({ timeout: 180000 })
    await w.getByText('Повторить ошибки', { exact: true }).waitFor()
    const out = path.join(root, 'output')
    const names = fs.readdirSync(out)
    assert.equal(names.length, 4)
    for (const file of names) {
      const image = sharp(path.join(out, file))
      const m = await image.metadata()
      assert.equal(m.width, file === 'стоп.png' ? 2048 : 520)
      assert.equal(m.height, file === 'стоп.png' ? 1528 : 392)
      const stats = await image.stats()
      assert(stats.channels[1].max > 100)
      if (file === 'три.png') {
        assert.equal(stats.channels[3].min, 0)
        assert.equal(stats.channels[3].max, 255)
      }
    }
    assert.equal(await app.evaluate(({ app }) => app.isHardwareAccelerationEnabled()), false)
    console.log('Готово', names)
    await w.screenshot({ path: '../../.claude/artifacts/upscale-cpu/queue.png' })
  } finally {
    await app.close()
  }
}
await check()
