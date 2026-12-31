import { spawn } from 'node:child_process'
import { constants } from 'node:fs'
import { copyFile, link, mkdir, mkdtemp, open, rm } from 'node:fs/promises'
import { dirname, join, parse } from 'node:path'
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
export function cpuCommand(root: string, input: string, output: string, scale: 2 | 4) {
  const model = scale === 4 ? 'realesrgan-x4plus-anime' : 'realesr-animevideov3-x2'
  return { program: join(root, 'upscale-cpu.exe'), args: [input, output, join(root, 'models', model), String(scale)] }
}

export class EngineFailure extends Error {}
function run(
  root: string,
  input: string,
  output: string,
  scale: 2 | 4,
  signal: AbortSignal,
  onProgress: (percent: number) => void,
) {
  signal.throwIfAborted()
  const { program, args } = cpuCommand(root, input, output, scale)
  return new Promise<void>((resolve, reject) => {
    const child = spawn(program, args, { windowsHide: true, signal })
    let diskFull = false
    let previous = -1
    child.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString()
      if (/80070070|80030070/i.test(text)) { diskFull = true }
      const percent = percentage(text)
      if (percent !== undefined && percent > previous) {
        previous = percent
        onProgress?.(percent)
      }
    })
    child.on('error', (err) => {
      if (!signal.aborted) { reject(new EngineFailure('Не удалось запустить CPU-движок. ' + err.message)) }
    })
    child.on('close', (code) => {
      if (signal.aborted) { reject(signal.reason) }
      else if (code === 0) { resolve() }
      else if (diskFull) { reject(Object.assign(Error('Недостаточно места'), { code: 'ENOSPC' })) }
      else if (code === 2) { reject(Error('Проверьте изображение, кодек и папку вывода')) }
      else if (code === 3) { reject(Error('Слишком большое изображение для ×8')) }
      else { reject(new EngineFailure('CPU-движок остановлен. Код ' + String(code) + '. Проверьте модели и память.')) }
    })
  })
}
export async function upscale(
  root: string,
  input: string,
  signal: AbortSignal,
  report: (status: string, progress: number) => void,
) {
  const dir = join(dirname(input), 'output')
  await mkdir(dir, { recursive: true })
  const temp = await mkdtemp(join(dir, '.upscale-'))
  try {
    const first = join(temp, '4.png')
    const second = join(temp, '8.png')
    report('Увеличение ×4', 0)
    await run(root, input, first, 4, signal, (p) => report('Увеличение ×4', p / 2))
    const size = await dimensions(first)
    signal.throwIfAborted()
    report('Доводка ×2', 50)
    await run(root, first, second, 2, signal, (p) => report('Доводка ×2', 50 + p / 2))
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
