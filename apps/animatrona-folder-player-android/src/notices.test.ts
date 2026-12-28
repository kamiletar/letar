import renderer from '@letar/exoplayer-ass/android/src/main/assets/animatrona-ass.json'
import { expect, test } from 'bun:test'
import { dependencies } from '../package.json'
import local from './notices.json'
import { rendererRelease } from './rendererRelease'

const notices = [...local, ...renderer]

test('уведомления соответствуют прямым сторонним зависимостям', () => {
  for (const name of Object.keys(dependencies)) {
    if (name.startsWith('@letar/')) { continue }
    const item = notices.find((entry) => entry.name === name)
    expect(item?.version).toBe(require(name + '/package.json').version)
  }
})

test('тексты для рендерера и движков доступны без сети', () => {
  const names = notices.map((entry) => entry.name)
  expect(new Set(names).size).toBe(names.length)
  for (
    const name of [
      'libass',
      'libass-android',
      'libass-cmake',
      'FreeType',
      'Fontconfig',
      'FriBidi',
      'HarfBuzz',
      'libunibreak',
      'Expat',
      'Media3',
      'Hermes',
      'Roboto Medium Numbers',
      'metro-runtime',
      'Fresco',
      'Bolts',
      'Yoga',
      'Infer',
    ]
  ) { expect(names).toContain(name) }
  for (const entry of notices) {
    expect(entry.text.length).toBeGreaterThan(500)
    expect(entry.text).not.toMatch(/<html|�/i)
  }
  expect(notices.find((entry) => entry.name === 'FriBidi')?.text).toContain('END OF TERMS AND CONDITIONS')
})

test('ссылка ведёт на выпуск установленной библиотеки', () => {
  const { version } = require('@letar/exoplayer-ass/package.json')
  expect(rendererRelease).toBe('https://github.com/kamiletar/letar/releases/tag/exoplayer-ass-v' + version)
})
