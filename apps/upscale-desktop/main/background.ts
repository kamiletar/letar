import { app, BrowserWindow, dialog } from 'electron'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { addFiles, registerAppHandlers } from './ipc/app.handlers'

// Даже интерфейс не требует графического ускорения.
app.disableHardwareAcceleration()
// Лаунчер удаляет каталог распаковки вместе с профилем при выходе.
if (app.isPackaged && process.env.PORTABLE_EXECUTABLE_FILE) {
  const profile = join(dirname(process.execPath), 'profile')
  mkdirSync(profile, { recursive: true })
  app.setPath('userData', profile)
  app.setPath('sessionData', profile)
}
const pending: string[] = []
let window: BrowserWindow | undefined
function receive(args: string[]) {
  const files = args.filter((path) => !path.startsWith('-') && /\.(jpe?g|png|webp)$/i.test(path))
  if (!window) {
    pending.push(...files)
    return
  }
  if (window.isMinimized()) { window.restore() }
  window.focus()
  if (files.length) { void addFiles(files) }
}
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  receive(process.argv.slice(process.defaultApp ? 2 : 1))
  app.on('second-instance', (_, argv) => receive(argv.slice(1)))
  app.on('open-file', (event, path) => {
    event.preventDefault()
    receive([path])
  })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(async () => {
    window = new BrowserWindow({
      title: 'Upscale 8×',
      width: 930,
      height: 700,
      minWidth: 660,
      minHeight: 540,
      autoHideMenuBar: true,
      backgroundColor: '#11211f',
      webPreferences: {
        preload: join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
      show: false,
    })
    registerAppHandlers(window)
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (event) => event.preventDefault())
    window.once('ready-to-show', () => window?.show())
    if (app.isPackaged) { await window.loadFile(join(process.resourcesPath, 'renderer', 'out', 'index.html')) }
    else { await window.loadURL('http://localhost:' + (process.argv[2] || 8888)) }
    if (pending.length) { await addFiles(pending) }
  }).catch((error) => {
    dialog.showErrorBox('Ошибка запуска', String(error))
    app.quit()
  })
}
