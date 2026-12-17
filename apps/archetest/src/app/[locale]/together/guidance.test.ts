import { expect, it } from 'vitest'
import { VIEW_CODES } from '../_lib/perspectives'
import { pairReading, reconnect, stepFor } from './guidance'

it('55 симметричных разборов с шагом каждого участника на обоих языках', () => {
  for (const lang of ['ru', 'en']) {
    const unique = new Set<string>()
    for (const a of VIEW_CODES) {
      for (const b of VIEW_CODES) {
        const result = pairReading(a, b, lang)
        expect(result).toEqual(pairReading(b, a, lang))
        expect(result.risk.length).toBeGreaterThan(15)
        expect(stepFor(a, lang)).toContain(lang === 'ru' ? '«' : '“')
        unique.add(result.plus)
      }
    }
    expect(unique.size).toBe(55)
  }
})
it('не возлагает первый шаг на того, кому трудно начать', () => {
  expect(reconnect('message', 'initiate', 'ru')).toContain('ответ')
  expect(reconnect('initiate', 'message', 'ru')).toContain('одно сообщение')
  expect(reconnect('message', 'message', 'ru')).toContain('напоминание')
  expect(reconnect('initiate', 'space', 'ru')).toContain('не пишите')
})
