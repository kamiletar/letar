import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type { ElectronAPI, State } from '../renderer/types/electron'
const api: ElectronAPI = {
  select: (folder) => ipcRenderer.invoke('select', folder),
  drop: (files) => ipcRenderer.invoke('add', files.map((file) => webUtils.getPathForFile(file))),
  start: () => ipcRenderer.invoke('start'),
  stop: () => ipcRenderer.send('stop'),
  clear: () => ipcRenderer.send('clear'),
  open: (index) => ipcRenderer.send('open', index),
  listen: (listener) => {
    const handler = (_: Electron.IpcRendererEvent, state: State) => listener(state)
    ipcRenderer.on('state', handler)
    ipcRenderer.send('ready')
    return () => {
      ipcRenderer.off('state', handler)
    }
  },
}
contextBridge.exposeInMainWorld('electronAPI', api)
