import { app } from 'electron'
import path from 'node:path'

/** В сборке electron-builder копирует эти файлы прямо в resources, рядом с app.asar. */
export function getAppResource(file: 'icon.ico' | 'icon.png' | 'splash.html'): string {
  const dir = app.isPackaged ? process.resourcesPath : path.join(__dirname, '..', 'resources')
  return path.join(dir, file)
}

export function getIconPath(): string {
  return getAppResource(process.platform === 'win32' ? 'icon.ico' : 'icon.png')
}
