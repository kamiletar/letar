import { type Tree } from '@nx/devkit'
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import { describe, expect, it } from 'vitest'
import { newLibGenerator } from './generator.js'

function contents(tree: Tree) {
  return tree.listChanges().map((change) => [change.path, change.content?.toString()])
}

describe('публичный new-lib', () => {
  it.each([false, true])('создаёт независимый каркас (react=%s)', async (react) => {
    const tree = createTreeWithEmptyWorkspace()
    await newLibGenerator(tree, { name: 'catalog', scope: 'outside', directory: 'packages/domain', react })
    const root = 'packages/domain/catalog'
    expect(JSON.parse(tree.read(`${root}/package.json`, 'utf8')!).name).toBe('@outside/catalog')
    expect(tree.exists(`${root}/src/lib/feature.${react ? 'tsx' : 'ts'}`)).toBe(true)
    expect(tree.exists(`${root}/src/lib/feature.${react ? 'ts' : 'tsx'}`)).toBe(false)
    expect(tree.read(`${root}/dprint.json`, 'utf8')).toContain('../../../node_modules/@letar/nx/')
    expect(JSON.stringify(contents(tree))).not.toMatch(
      /@letar\/(?:ui|source|generators)|\.claude\/(?!skills\/)|tsgo|oxlint/,
    )
  })

  it.each([
    { name: '../escape', scope: 'outside' },
    { name: 'BadName', scope: 'outside' },
    { name: 'valid', scope: undefined as unknown as string },
    { name: 'con', scope: 'outside' },
    { name: 'valid', scope: '@outside' },
    { name: 'valid', scope: 'outside', directory: '/absolute' },
    { name: 'valid', scope: 'outside', directory: 'libs/../apps' },
    { name: 'valid', scope: 'outside', directory: 'C:\\escape' },
  ])('не пишет файлы при невалидных опциях %o', async (options) => {
    const tree = createTreeWithEmptyWorkspace()
    const before = contents(tree)
    await expect(newLibGenerator(tree, options)).rejects.toThrow()
    expect(contents(tree)).toEqual(before)
  })

  it.each(['directory', 'project', 'package', 'case', 'package-override', 'ancestor', 'file'])(
    'отклоняет коллизию %s без записей',
    async (collision) => {
      const tree = createTreeWithEmptyWorkspace()
      if (collision === 'directory') { tree.write('libs/catalog/keep.txt', 'важно') }
      else if (collision === 'case') { tree.write('LIBS/Catalog/keep.txt', 'важно') }
      else if (collision === 'file') { tree.write('libs', 'важно') }
      else if (collision === 'package-override') {
        tree.write('apps/existing/project.json', JSON.stringify({ name: 'different-project' }))
        tree.write('apps/existing/package.json', JSON.stringify({ name: '@outside/catalog' }))
      } else if (collision === 'ancestor') {
        tree.write('libs/project.json', JSON.stringify({ name: 'existing-parent' }))
      } else {tree.write(
          'apps/existing/project.json',
          JSON.stringify({ name: collision === 'project' ? 'catalog' : '@outside/catalog' }),
        )}
      const before = contents(tree)
      await expect(newLibGenerator(tree, { name: 'catalog', scope: 'outside' })).rejects.toThrow('уже существует')
      expect(contents(tree)).toEqual(before)
    },
  )
})
