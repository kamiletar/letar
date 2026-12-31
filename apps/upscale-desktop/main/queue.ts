import { spawn } from 'node:child_process'
import { constants } from 'node:fs'
import { copyFile, link, mkdir, mkdtemp, open, rm } from 'node:fs/promises'
import { dirname, join, parse } from 'node:path'
export function gpuIndex(text: string) {
  return [...text.matchAll(/^\[(\d+)\s+([^\]]+)\]\s+queueC=/gm)].find((match) =>
    /NVIDIA|Radeon RX|Intel.*Arc/i.test(match[2]!)
  )?.[1]
}
export function percentage(text: string) {
  const value = [...text.matchAll(/(\d+[.,]\d+)\s*%/g)].at(-1)?.[1]
  return value ? Math.floor(Number(value.replace(',', '.'))) : undefined
}
// Файл готов целиком до публикации. При совпадении имени создаём отдельную копию.
export async function publish(file: string, dir: string, stem: string) {
  for (let n = 1;; n++) {
    const target = join(dir, stem + (n === 1 ? '' : ' (' + n + ')') + '.png')
    try {
      await link(file, target).catch(async (error: NodeJS.ErrnoException) => {
        if (!['EPERM', 'ENOSYS', 'ENOTSUP', 'EINVAL'].includes(error.code ?? '')) { throw error }
        await copyFile(file, target, constants.COPYFILE_EXCL)
      })
      return target
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') { throw error }
    }
  }
}
async function dimensions(path: string) {
  const file = await open(path, 'r')
  try {
    const header = Buffer.alloc(24)
    const end = Buffer.alloc(12)
    await file.read(header, 0, 24, 0)
    await file.read(end, 0, 12, (await file.stat()).size - 12)
    if (header.toString('hex', 0, 8) !== '89504e470d0a1a0a' || end.toString('ascii', 4, 8) !== 'IEND') {
      throw Error('Неполный PNG')
    }
    return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) }
  } finally {
    await file.close()
  }
}
const models = ['realesrgan-x4plus-anime', 'realesr-animevideov3'] as const
function run(
  root: string,
  input: string,
  output: string,
  scale: 2 | 4,
  signal: AbortSignal,
  gpu?: string,
  onProgress?: (percent: number) => void,
) {
  const args = [
    '-i',
    input,
    '-o',
    output,
    '-m',
    join(root, 'models'),
    '-n',
    models[scale === 4 ? 0 : 1],
    '-s',
    String(scale),
  ]
  if (gpu) { args.push('-g', gpu) }
  return new Promise<string>((resolve, reject) => {
    const child = spawn(join(root, 'realesrgan-ncnn-vulkan.exe'), args, { windowsHide: true, signal })
    let log = ''
    let previous = -1
    child.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString()
      log = (log + text).slice(-8192)
      const percent = percentage(text)
      if (percent !== undefined && percent > previous) {
        previous = percent
        onProgress?.(percent)
      }
    })
    child.on('error', (err) => {
      if (!signal.aborted) { reject(err) }
    })
    child.on('close', (code) => {
      if (signal.aborted) { reject(signal.reason) }
      else if (code !== 0) { reject(Object.assign(Error('Сбой Real-ESRGAN'), { log })) }
      else { resolve(log) }
    })
  })
}
export async function upscale(
  root: string,
  input: string,
  signal: AbortSignal,
  report: (status: string, progress: number) => void,
  gpu?: string,
) {
  const dir = join(dirname(input), 'output')
  await mkdir(dir, { recursive: true })
  const temp = await mkdtemp(join(dir, '.upscale-'))
  try {
    const first = join(temp, '4.png')
    const second = join(temp, '8.png')
    report('Увеличение ×4', 0)
    await run(root, input, first, 4, signal, gpu, (p) => report('Увеличение ×4', p / 2))
    const size = await dimensions(first)
    signal.throwIfAborted()
    report('Доводка ×2', 50)
    await run(root, first, second, 2, signal, gpu, (p) => report('Доводка ×2', 50 + p / 2))
    const final = await dimensions(second)
    if (final.width !== size.width * 2 || final.height !== size.height * 2) {
      throw Error('Неверные размеры результата')
    }
    signal.throwIfAborted()
    const path = await publish(second, dir, parse(input).name)
    return { path, label: final.width + ' × ' + final.height + ' px' }
  } finally {
    await rm(temp, { recursive: true, force: true, maxRetries: 3 })
  }
}

export async function detectGpu(root: string, temp: string, signal: AbortSignal) {
  const dir = await mkdtemp(join(temp, 'upscale-gpu-'))
  try {
    // Проверяем обе модели на одном устройстве до начала обработки очереди.
    const candidates = new Set(['0'])
    for (const gpu of candidates) {
      const first = join(dir, gpu + '-4.png')
      const second = join(dir, gpu + '-8.png')
      try {
        const log = await run(root, join(root, 'probe.png'), first, 4, signal, gpu)
        const other = gpuIndex(log)
        if (other) { candidates.add(other) }
        await run(root, first, second, 2, signal, gpu)
        const size = await dimensions(second)
        if (size.width === 128 && size.height === 128) { return gpu }
      } catch (error) {
        signal.throwIfAborted()
        const log = (error as { log?: string }).log ?? ''
        for (const match of log.matchAll(/^\[(\d+)\s+[^\]]+\]\s+queueC=/gm)) { candidates.add(match[1]!) }
      }
    }
    throw Error('Нет доступного устройства Vulkan')
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 3 })
  }
}
