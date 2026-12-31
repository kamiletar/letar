import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { gpuIndex, percentage, publish } from './queue'

it('выбирает дискретное устройство и понимает обе локали', () => {
  expect(gpuIndex('[0 Intel UHD] queueC=1\n[1 NVIDIA RTX] queueC=1')).toBe('1')
  expect(percentage('5.35%\n64,40%')).toBe(64)
  expect(percentage('23.4%')).toBe(23)
})
it('две записи с одним именем сохраняют оба результата и старый файл', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'upscale-test-'))
  try {
    const old = join(dir, 'Кадр.png')
    await writeFile(old, 'старый')
    const outputs = await Promise.all(['a', 'b'].map(async (key) => {
      const file = join(dir, key)
      await writeFile(file, key)
      return publish(file, dir, 'Кадр')
    }))
    expect(new Set(outputs).size).toBe(2)
    expect(await readFile(old, 'utf8')).toBe('старый')
    expect(await Promise.all(outputs.map((file) => readFile(file, 'utf8')))).toEqual(['a', 'b'])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
