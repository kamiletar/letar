/**
 * Генерация PNG/ICO иконок из resources/icon.svg
 * Запуск: node scripts/generate-icons.mjs
 */
import { generateIcons } from '@letar/icon-generator'
import { copyFileSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const resourcesDir = join(__dirname, '..', 'resources')

await generateIcons({
  svgBuffer: readFileSync(join(resourcesDir, 'icon.svg')),
  outDir: resourcesDir,
  log: console.log,
})

copyFileSync(join(resourcesDir, 'icon-16.png'), join(__dirname, '../vendor/realesrgan/probe.png'))
