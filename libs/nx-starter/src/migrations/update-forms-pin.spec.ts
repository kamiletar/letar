import { addProjectConfiguration, readJson, writeJson } from '@nx/devkit'
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import { describe, expect, it } from 'vitest'
import { updateFormsPin } from './update-forms-pin.js'

describe('updateFormsPin', () => {
  it('обновляет точные пины в корне и в проекте с произвольным путём', () => {
    const tree = createTreeWithEmptyWorkspace()
    addProjectConfiguration(tree, 'game', { root: 'products/game' })
    writeJson(tree, 'package.json', { devDependencies: { '@letar/forms': '3.1.1' } })
    const app = {
      name: 'game',
      scripts: { check: 'my-check' },
      dependencies: { '@letar/forms': '3.1.1', '@letar/forms-core': '0.31.0', '@letar/forms-query': '0.4.1' },
    }
    writeJson(tree, 'products/game/package.json', app)

    updateFormsPin(tree)

    expect(readJson(tree, 'package.json').devDependencies).toEqual({ '@letar/forms': '3.2.1' })
    expect(readJson(tree, 'products/game/package.json')).toEqual({
      ...app,
      dependencies: { ...app.dependencies, '@letar/forms': '3.2.1', '@letar/forms-core': '0.33.0' },
    })
  })

  it('сохраняет пользовательские диапазоны и старое ядро без точного пина форм', () => {
    const tree = createTreeWithEmptyWorkspace()
    for (const [name, version] of [['range', '^3.1.1'], ['newer', '3.3.0']]) {
      addProjectConfiguration(tree, name, { root: `libs/${name}` })
      writeJson(tree, `libs/${name}/package.json`, {
        name,
        dependencies: { '@letar/forms': version, '@letar/forms-core': '0.31.0' },
      })
    }
    addProjectConfiguration(tree, 'docs', { root: 'docs' })
    const before = tree.listChanges()

    updateFormsPin(tree)
    updateFormsPin(tree)

    expect(tree.listChanges()).toEqual(before)
  })
})
