import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const files = {
  'realesrgan-ncnn-vulkan.exe': '07E49F7CBB4EDE01AE4DD4C399D3A7E5846E3D2085C3128EFF881E55CB7B1A0C',
  'vcomp140.dll': '8F72EF2E483465444B2059FC6744D6CB22CD8D8A27F6FA56BEFD2A42DCD0F78B',
  'models/realesr-animevideov3-x2.bin': '548A36F9C3F4AB8DA56CD3B13BADF23968BEE207B396DAD14D04B830E5F2AB2D',
  'models/realesr-animevideov3-x2.param': 'B88FF4F00EBF019A7FDAC17FDD45A7FD3665D37509EFC5BAF2E4DA2E24420A04',
  'models/realesrgan-x4plus-anime.bin': 'FE01C269CFD10CDEF8E018AB66EBE750CF79C7AF4D1F9C16C737E1295229BACC',
  'models/realesrgan-x4plus-anime.param': '2B8FB6E0AE4D2D85704CA08C119A2F5EA40ADD4F2ECD512EB7F4CD44B6127ED4',
}
async function valid(root) {
  for (const [name, hash] of Object.entries(files)) {
    const data = await readFile(join(root, name)).catch(() => null)
    if (!data || createHash('sha256').update(data).digest('hex').toUpperCase() !== hash) { return false }
  }
  return true
}
const destination = 'vendor/realesrgan'
if (!await valid(destination)) {
  const temp = await mkdtemp(join(tmpdir(), 'upscale-engine-'))
  try {
    let source = process.env.UPSCALE_VENDOR
    if (!source) {
      const response = await fetch(
        'https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-windows.zip',
      )
      if (!response.ok) { throw new Error('Ошибка скачивания Real-ESRGAN ' + response.status) }
      const zip = join(temp, 'models.zip')
      await writeFile(zip, new Uint8Array(await response.arrayBuffer()))
      execFileSync('tar.exe', ['-xf', zip, '-C', temp], { windowsHide: true })
      source = await valid(temp) ? temp : join(temp, 'realesrgan-ncnn-vulkan-20220424-windows')
    }
    if (!await valid(source)) { throw new Error('Проверка файлов Real-ESRGAN не пройдена') }
    await mkdir(join(destination, 'models'), { recursive: true })
    for (const name of Object.keys(files)) { await copyFile(join(source, name), join(destination, name)) }
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}
