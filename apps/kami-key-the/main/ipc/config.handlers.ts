/**
 * IPC handlers для конфигурации
 *
 * config:get — загрузить текущий конфиг
 * config:save — сохранить + перезагрузить хоткеи + broadcast
 * config:cycleLayout — переключить раскладку
 */

import { ipcMain } from 'electron'
import { firstReservedMapping } from '../../shared/reserved-shortcuts'
import type { KeymapConfig } from '../../src/types'
import { applyConfig, doCycleLayout, getConfig } from '../background'

export function registerConfigHandlers(): void {
  ipcMain.handle('config:get', (): KeymapConfig => {
    return getConfig()
  })

  ipcMain.handle('config:save', (_event, config: KeymapConfig): void => {
    for (const layout of config.layouts) {
      const conflict = firstReservedMapping(layout.mappings, config.specialActions)
      if (conflict) {
        throw new Error('Сочетание используется системной командой «' + conflict.reason + '»')
      }
    }
    applyConfig(config)
    console.log('Конфиг обновлён из редактора')
  })

  ipcMain.handle('config:cycleLayout', (): KeymapConfig => {
    return doCycleLayout()
  })
}
