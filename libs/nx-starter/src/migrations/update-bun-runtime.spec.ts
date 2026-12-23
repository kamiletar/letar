import { readJson, writeJson } from '@nx/devkit'
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import { describe, expect, it } from 'vitest'
import { updateBunRuntime } from './update-bun-runtime.js'

describe('updateBunRuntime', () => {
  it('обновляет версию Bun, заданную прежним пресетом, и сохраняет другие настройки', () => {
    const tree = createTreeWithEmptyWorkspace()
    const original = {
      packageManager: 'bun@1.4.4',
      engines: { node: '>=24.22.1 <25', bun: '1.4.4 || 1.4.5' },
      scripts: { check: 'custom-check' },
    }
    writeJson(tree, 'package.json', original)

    updateBunRuntime(tree)
    updateBunRuntime(tree)

    expect(readJson(tree, 'package.json')).toEqual({
      ...original,
      packageManager: 'bun@1.5.0',
      engines: { ...original.engines, bun: '1.4.4 || 1.4.5 || 1.5.0' },
    })
  })

  it('сохраняет явно выбранные командой версии', () => {
    const tree = createTreeWithEmptyWorkspace()
    const original = { packageManager: 'bun@1.4.5', engines: { bun: '^1.4.0' } }
    writeJson(tree, 'package.json', original)

    updateBunRuntime(tree)

    expect(readJson(tree, 'package.json')).toEqual(original)
  })
})
