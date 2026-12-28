import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import { expect, it } from 'vitest'
import { androidAppGenerator } from './generator'
const options = { name: 'sample-player', applicationId: 'com.letar.sample', displayName: 'Тест' }
function setup() {
  const tree = createTreeWithEmptyWorkspace()
  tree.write('package.json', JSON.stringify({ dependencies: { 'react-native': '0.89.1', react: '^19.3.1' } }))
  return tree
}
it('сохраняет очередь, упаковывает JS и запрещает повтор', () => {
  const tree = setup()
  const path = 'apps/sample-player/tasks/a.md'
  const bytes = Buffer.from('Пример\r\n')
  tree.write(path, bytes)
  androidAppGenerator(tree, options)
  expect(tree.read(path)).toEqual(bytes)
  expect(tree.read('apps/sample-player/android/app/build.gradle', 'utf8')).toContain('debuggableVariants = []')
  expect(tree.read('apps/sample-player/android/app/src/main/AndroidManifest.xml', 'utf8')).not.toContain(
    'android.permission.INTERNET',
  )
  expect(() => androidAppGenerator(tree, options)).toThrow()
})
it('проверяет идентификаторы до записи', () => {
  const tree = setup()
  tree.write('apps/other/android/app/build.gradle.kts', 'applicationId = "com.letar.sample"')
  expect(() => androidAppGenerator(tree, options)).toThrow(/applicationId/)
  expect(tree.exists('apps/sample-player')).toBe(false)
})
it('защищает исходники и границы каталога', () => {
  const tree = setup()
  tree.write('apps/sample-player/src/a.ts', '')
  expect(() => androidAppGenerator(tree, options)).toThrow()
  expect(() => androidAppGenerator(tree, { ...options, name: '../bad' })).toThrow()
})
