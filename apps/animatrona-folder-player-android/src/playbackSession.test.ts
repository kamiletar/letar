import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

test('Ключ серии меняет проигрыватель, сохраняя владельца яркости до выхода', () => {
  const app = readFileSync('src/App.tsx', 'utf8')
  const screen = readFileSync('src/PlaybackScreen.tsx', 'utf8')
  expect(app).not.toContain('key={watch}')
  expect(screen).toContain('<Episode key={props.id}')
  expect(screen.indexOf('usePlayerLevels()')).toBeLessThan(screen.indexOf('function Episode('))
})
