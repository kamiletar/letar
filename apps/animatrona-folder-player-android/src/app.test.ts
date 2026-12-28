import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
test('для запуска не нужен сетевой доступ', () => {
  expect(readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8')).toContain(
    'android.permission.INTERNET" tools:node="remove"',
  )
})
