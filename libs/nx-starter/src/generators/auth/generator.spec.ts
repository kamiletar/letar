import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import { describe, expect, it } from 'vitest'
import { newAppGenerator } from '../new-app/generator.js'
import { authGenerator } from './generator.js'

function existingApp() {
  const tree = createTreeWithEmptyWorkspace()
  tree.write('.letar/starter.json', '{}')
  newAppGenerator(tree, { name: 'web', scope: 'outside', auth: 'none' })
  return tree
}

describe('auth', () => {
  it('включает почтовый вход и ссылку на главной в новом приложении', () => {
    const tree = createTreeWithEmptyWorkspace()
    newAppGenerator(tree, { name: 'web', scope: 'outside' })
    expect(JSON.parse(tree.read('apps/web/letar-auth.json', 'utf8')!).mode).toBe('email')
    expect(tree.read('apps/web/src/app/page.tsx', 'utf8')).toContain('href="/sign-in"')
    expect(tree.read('apps/web/src/app/layout.tsx', 'utf8')).toContain('<LetarAuthSync />')
  })

  it('подключает Ключницу и сохраняет последующие правки приложения', () => {
    const tree = existingApp()
    authGenerator(tree, { project: 'web', mode: 'hub' })
    const path = 'apps/web/src/app/account/page.tsx'
    tree.write(path, tree.read(path, 'utf8') + '\n// Правка команды.\n')
    const before = tree.listChanges()
    authGenerator(tree, { project: 'web', mode: 'hub' })
    expect(tree.listChanges()).toEqual(before)
    expect(tree.read('apps/web/src/lib/auth.ts', 'utf8')).toContain("authMode = 'hub'")
    expect(() => authGenerator(tree, { project: 'web', mode: 'email' })).toThrow('Профиль уже настроен')
  })

  it('перечисляет конфликты и сохраняет существующий код', () => {
    const tree = existingApp()
    tree.write('apps/web/src/lib/auth.ts', '// Текущий вход.\n')
    tree.write('apps/web/src/app/sign-in/page.tsx', '// Текущая страница.\n')
    const before = tree.listChanges()
    expect(() => authGenerator(tree, { project: 'web' })).toThrow(
      /Конфликты:\n[\s\S]*sign-in\/page\.tsx[\s\S]*lib\/auth\.ts/,
    )
    expect(tree.listChanges()).toEqual(before)
  })
})
