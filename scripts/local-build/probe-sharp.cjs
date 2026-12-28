// Выполняется от штатного пользователя в финальном образе.
const sharp = require('sharp')
const assert = require('node:assert/strict')
async function probe() {
  const png = await sharp({ create: { width: 8, height: 6, channels: 3, background: '#128a61' } }).png().toBuffer()
  const webp = await sharp(png).resize(4, 3).webp({ lossless: true }).toBuffer()
  const { data, info } = await sharp(webp).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  assert.deepEqual([info.width, info.height, ...data.subarray(0, 3)], [4, 3, 18, 138, 97])
  console.log(sharp.versions.sharp, 'PNG 8x6 -> WebP 4x3')
}
probe().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
