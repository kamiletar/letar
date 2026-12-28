import { expect, test } from 'bun:test'
import { accent } from './brand'

test('фиолетовый Animatrona даёт читаемую подпись на белом и белый знак на кнопке', () => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const value = Number.parseInt(accent.slice(i, i + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  expect(1.05 / (luminance + 0.05)).toBeGreaterThanOrEqual(4.5)
  expect(b).toBeGreaterThan(r)
  expect(r).toBeGreaterThan(g)
})
