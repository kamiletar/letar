import { app, type BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { readdir, stat } from 'node:fs/promises'
import { basename, isAbsolute, join } from 'node:path'
import type { Item } from '../../renderer/types/electron'
import { detectGpu, upscale } from '../queue'

const supported = /\.(png|jpe?g|webp)$/i
const items: Item[] = []
const paths: string[] = []
let controller: AbortController | undefined
let message = ''
let main: BrowserWindow
function notify() {
  if (!main.isDestroyed()) { main.webContents.send('state', { items, busy: !!controller, message }) }
}
export async function addFiles(inputs: string[]) {
  const files: string[] = []
  for (const input of inputs) {
    if (!isAbsolute(input)) { continue }
    const info = await stat(input).catch(() => null)
    if (info?.isDirectory()) {
      const entries = await readdir(input, { withFileTypes: true }).catch(() => [])
      for (const entry of entries) {
        if (entry.isFile() && supported.test(entry.name)) { files.push(join(input, entry.name)) }
      }
    } else if (info?.isFile() && supported.test(input)) { files.push(input) }
  }
  const known = new Set(paths.map((p) => p.toLowerCase()))
  const before = paths.length
  for (const file of files) {
    if (known.has(file.toLowerCase())) { continue }
    known.add(file.toLowerCase())
    paths.push(file)
    items.push({ name: basename(file), progress: 0, status: 'В очереди' })
  }
  message = paths.length !== before
    ? ''
    : files.length
    ? 'Эти файлы уже в очереди'
    : 'Выберите доступные PNG, JPG или WebP'
  notify()
}
async function start() {
  if (controller || !paths.length) { return }
  controller = new AbortController()
  const { signal } = controller
  const root = app.isPackaged
    ? join(process.resourcesPath, 'realesrgan')
    : join(app.getAppPath(), 'vendor', 'realesrgan')
  message = 'Проверяю видеокарту…'
  notify()
  try {
    const gpu = await detectGpu(root, app.getPath('temp'), signal)
    message = ''
    for (const [index, path] of paths.entries()) {
      if (signal.aborted) { break }
      const item = items[index]!
      if (item.output) { continue }
      item.error = false
      try {
        const result = await upscale(root, path, signal, (status, progress) => {
          item.status = status
          item.progress = progress
          notify()
        }, gpu)
        item.output = result.path
        item.status = result.label
        item.progress = 100
      } catch (error) {
        item.error = !signal.aborted
        const code = (error as NodeJS.ErrnoException).code
        item.status = signal.aborted
          ? 'Остановлено'
          : code === 'ENOSPC'
          ? 'Недостаточно места'
          : code === 'EACCES' || code === 'EPERM'
          ? 'Нет доступа к папке'
          : 'Ошибка. Проверьте файл, память и Vulkan'
      }
      notify()
    }
  } catch {
    if (!signal.aborted) { message = 'Не удалось запустить Real-ESRGAN. Проверьте драйвер Vulkan.' }
  } finally {
    controller = undefined
    notify()
  }
}
export function registerAppHandlers(window: BrowserWindow) {
  main = window
  ipcMain.on('ready', notify)
  ipcMain.handle('select', async (_, folder: boolean) => {
    const result = await dialog.showOpenDialog(
      main,
      folder
        ? { properties: ['openDirectory'] }
        : {
          properties: ['openFile', 'multiSelections'],
          filters: [{ name: 'Изображения', extensions: ['png', 'jpeg', 'jpg', 'webp'] }],
        },
    )
    if (!result.canceled) { await addFiles(result.filePaths) }
  })
  ipcMain.handle('add', (_, files: string[]) => addFiles(files))
  ipcMain.handle('start', start)
  ipcMain.on('stop', () => controller?.abort())
  ipcMain.on('clear', () => {
    if (controller) { return }
    paths.length = 0
    items.length = 0
    message = ''
    notify()
  })
  ipcMain.on('open', (_, index: number) => {
    const path = items[index]?.output
    if (path) { shell.showItemInFolder(path) }
  })
  main.on('closed', () => controller?.abort())
}
