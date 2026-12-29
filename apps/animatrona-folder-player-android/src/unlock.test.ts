import { expect, test } from 'bun:test'
import { createUnlockSequence } from './unlock'

test('Три коротких нажатия разблокируют один раз, префикс может начинаться заново', () => {
  const press = createUnlockSequence()
  expect([true, true, false, true, false, true].map((up, i) => press(up, i * 300))).toEqual([
    false,
    false,
    false,
    true,
    false,
    false,
  ])
})
test('Слишком медленные и ошибочные сочетания не разблокируют плеер', () => {
  const press = createUnlockSequence()
  expect(press(true, 0)).toBe(false)
  expect(press(false, 1400)).toBe(false)
  expect(press(true, 2100)).toBe(false)
  expect(press(false, 2400)).toBe(false)
  expect(press(false, 2500)).toBe(false)
  expect(press(true, 2700)).toBe(false)
})
