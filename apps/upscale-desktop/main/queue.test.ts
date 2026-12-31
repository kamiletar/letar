import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { cpuCommand, percentage, publish } from './queue'

it('обе модели работают без Vulkan и выбора видеокарты', () => {
  for (const scale of [4, 2] as const) {
    const command = cpuCommand('root', 'вход.png', 'выход.png', scale)
    expect(command.program).toBe(join('root', 'upscale-cpu.exe'))
    expect(command.args).toEqual([
      'вход.png',
      'выход.png',
      join('root', 'models', scale === 4 ? 'realesrgan-x4plus-anime' : 'realesr-animevideov3-x2'),
      String(scale),
    ])
  }
})
it('понимает обе локали', () => {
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
