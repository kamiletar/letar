import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import { describe, expect, it } from 'vitest'
import { newAppGenerator } from '../new-app/generator.js'
import { deployGenerator } from './generator.js'

function workspace() {
  const tree = createTreeWithEmptyWorkspace()
  newAppGenerator(tree, { name: 'sample', scope: 'outside', directory: 'products' })
  tree.write('.letar/starter.json', '{}')
  return tree
}

describe('deploy', () => {
  it('подготавливает выбранное приложение и сохраняет локальные настройки при повторе', () => {
    const tree = workspace()
    deployGenerator(tree, { project: 'sample' })
    expect(tree.read('deploy/Dockerfile', 'utf8')).toContain('products/sample/server.js')
    expect(tree.read('deploy/compose.yaml', 'utf8')).toContain('127.0.0.1:')
    expect(tree.read('package.json', 'utf8')).toContain('node scripts/deploy/deploy.mjs init')
    expect(tree.exists('scripts/deploy/profile.mjs')).toBe(true)
    expect(tree.read('products/sample/src/app/api/letar-health/route.ts', 'utf8')).toContain("status: 'ok'")
    tree.write('deploy/compose.yaml', tree.read('deploy/compose.yaml', 'utf8')! + '# Локальная настройка\n')
    const before = tree.listChanges()
    deployGenerator(tree, { project: 'sample' })
    expect(tree.listChanges()).toEqual(before)
  })

  it.each(['Dockerfile', 'compose.yaml', '.dockerignore'])('сохраняет существующий %s', (path) => {
    const tree = workspace()
    tree.write(path, 'Настройки владельца')
    const before = tree.listChanges()
    expect(() => deployGenerator(tree, { project: 'sample' })).toThrow(path)
    expect(tree.listChanges()).toEqual(before)
  })

  it('выдаёт инструкцию для существующего Next config и сохраняет согласованный файл', () => {
    const tree = workspace()
    const path = 'products/sample/next.config.mjs'
    const original = 'const nextConfig = { poweredByHeader: false }\n'
    tree.write(path, original + 'export default nextConfig\n')
    const before = tree.listChanges()
    expect(() => deployGenerator(tree, { project: 'sample' })).toThrow('../../deploy/next-standalone.mjs')
    expect(tree.listChanges()).toEqual(before)
    const updated = "import { standaloneConfig } from '../../deploy/next-standalone.mjs'\n"
      + original + 'export default { ...nextConfig, ...standaloneConfig }\n'
    tree.write(path, updated)
    deployGenerator(tree, { project: 'sample' })
    expect(tree.read(path, 'utf8')).toBe(updated)
  })
})
