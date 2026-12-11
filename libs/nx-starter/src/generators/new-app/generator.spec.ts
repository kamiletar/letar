import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import { describe, expect, it } from 'vitest'
import { newAppGenerator } from './generator.js'

describe('new-app', () => {
  it('создаёт переносимое приложение, по умолчанию на порту 3000', () => {
    const tree = createTreeWithEmptyWorkspace()
    newAppGenerator(tree, { name: 'sample', scope: 'outside', directory: 'products/web', auth: 'none' })
    const root = 'products/web/sample'
    const manifest = JSON.parse(tree.read(`${root}/package.json`, 'utf8')!)
    const project = JSON.parse(tree.read(`${root}/project.json`, 'utf8')!)
    expect(manifest.name).toBe('@outside/sample')
    expect(project.targets.dev.options).toEqual({ command: 'next dev --webpack --port 3000', cwd: root })
    expect(project.targets.start.options.command).toBe('next start --port 3000')
    const generated = tree.listChanges().filter(({ path }) => path.startsWith(`${root}/`))
    expect(generated.map(({ content }) => content?.toString()).join('\n')).not.toMatch(
      /workspace:|@letar\/(?:ui|chakra-provider|analytics|env-load)|DATABASE_URL|Agent Mail/,
    )
  })

  it.each([0, -1, 65536, 80.1, NaN, '3000'])('отклоняет порт %s до записи', (port) => {
    const tree = createTreeWithEmptyWorkspace()
    const before = tree.listChanges()
    expect(() => newAppGenerator(tree, { name: 'sample', scope: 'outside', port: port as number })).toThrow('port')
    expect(tree.listChanges()).toEqual(before)
  })

  it('проверяет занятое имя в другом каталоге до записи', () => {
    const tree = createTreeWithEmptyWorkspace()
    tree.write('packages/old/project.json', JSON.stringify({ name: 'sample' }))
    const before = tree.listChanges()
    expect(() => newAppGenerator(tree, { name: 'sample', scope: 'outside' })).toThrow('уже существует')
    expect(tree.listChanges()).toEqual(before)
  })
})
