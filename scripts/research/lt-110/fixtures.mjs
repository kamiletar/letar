import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

await mkdir('uploads', { recursive: true })
for (const [name, width, height] of [['large', 3840, 2560], ['small', 800, 600]]) {
  const pixels = Buffer.alloc(width * height * 3)
  let state = 0x12345678
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      const offset = (y * width + x) * 3
      const grain = state >>> 28
      pixels[offset] = (x + (y >> 2) + grain) & 255
      pixels[offset + 1] = (y + (x >> 2) + grain) & 255
      pixels[offset + 2] = ((x >> 2) + (y >> 2) + grain) & 255
    }
  }
  const image = sharp(pixels, { raw: { width, height, channels: 3 } })
  await image.clone().jpeg({ quality: 92 }).toFile(`uploads/${name}.jpg`)
  if (name === 'large') {
    await image.resize(1800, 1200).png().toFile('uploads/large.png')
  }
}
