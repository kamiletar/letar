import { expect, test } from 'bun:test'
import { moduleRoots, verifyComponents } from '../scripts/release-inventory.mjs'

const model = '<compile><dependency name="unused"/></compile><package><dependency name="android:ui:1@aar"/></package>'
const entries = [{ name: 'sample', version: '1', text: 'MIT', android: ['android:ui:1@aar'] }]
test('вложенные пакеты Metro распознаются один раз на обеих системах', () => {
  expect(
    moduleRoots([
      'app/src/app.ts',
      'C:\\app\\node_modules\\.bun\\x\\node_modules\\@org\\lib\\main.js',
      'C:/app/node_modules/.bun/x/node_modules/@org/lib/a.js',
      '/node_modules/demo/index.js',
    ]),
  ).toEqual(['C:/app/node_modules/.bun/x/node_modules/@org/lib', '/node_modules/demo'])
})
test('проверяем версии Metro и только поставляемые зависимости модели Android', () => {
  expect(() => verifyComponents(model, [{ name: 'sample', version: '1' }], entries)).not.toThrow()
  expect(() => verifyComponents(model, [{ name: 'sample', version: '2' }], entries)).toThrow('sample')
  expect(() => verifyComponents(model.replace('1@aar', '2@aar'), [{ name: 'sample', version: '1' }], entries)).toThrow(
    'android:ui:2',
  )
  expect(() => verifyComponents('<package/>', [], entries)).toThrow()
  expect(() => verifyComponents(model, [], entries)).toThrow()
})
