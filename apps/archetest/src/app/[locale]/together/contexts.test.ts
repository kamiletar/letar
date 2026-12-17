import { describe, expect, it } from 'vitest'
import { change, COUNT, createState, kind, project, type Sheet } from './model'
import { order, reading, relation, support, thanksFromMe, topic } from './topics'

const sheet: Sheet = { traits: [], answers: Array(COUNT).fill(0), guesses: null }
const second: Sheet = { traits: [], answers: Array(COUNT).fill(1), guesses: null }
const contexts = ['couple', 'home', 'friends', 'family', 'work'] as const
describe('Пять вариантов сравнения', () => {
  it('различает контексты и сохраняет смысл старых позиций', () => {
    expect(kind.options).toEqual(contexts)
    expect(topic(2, 'ru', 'couple').question).toContain('субботу вдвоём')
    expect(topic(5, 'en', 'home').title).toContain('disagreement')
    for (const lang of ['ru', 'en']) {
      for (let i = 0; i < COUNT; i++) {
        expect(new Set(['friends', 'family', 'work'].map((k) => topic(i, lang, kind.parse(k)).question)).size).toBe(3)
      }
    }
  })
  for (const context of contexts) {
    it(context + ' — полный набор и симметричные рекомендации', () => {
      const ids = order(['OBC'], context)
      expect(new Set(ids)).toEqual(new Set(sheet.answers.keys()))
      for (const lang of ['ru', 'en']) {
        for (const i of ids) {
          const item = topic(i, lang, context)
          expect(item.question.endsWith('?')).toBe(true)
          expect(new Set(item.answers).size).toBe(3)
          expect(item.thanks).toHaveLength(3)
          expect(item.plan.length).toBeGreaterThan(20)
          expect(relation(sheet, second, i, context)).toBe(relation(second, sheet, i, context))
          expect(reading(sheet, second, i, lang, context)).toEqual(reading(second, sheet, i, lang, context))
          if (context === 'work') {
            expect(JSON.stringify(item)).not.toMatch(
              /близк|семь|свидани|ссоры|date night|your partner|after a disagreement/i,
            )
          }
          if (context !== 'couple' && context !== 'home') {
            expect(reading(sheet, sheet, i, lang, context).question).toBe(item.question)
          }
        }
      }
      expect(support(sheet, second)?.match).toBe(false)
      expect(support(sheet, sheet)?.match).toBe(true)
    })
  }
  it('рабочее сравнение не принимает черты и догадки даже в прямом запросе', () => {
    const state = createState('work', '123456')
    for (const unsafe of [{ ...sheet, traits: ['OBC'] as const }, { ...sheet, guesses: sheet.answers }]) {
      expect(change(state, 'a', { type: 'share', sheet: { ...unsafe, traits: [...unsafe.traits] } }, 0)).toBeNull()
    }
    const a = change(state, 'a', { type: 'share', sheet }, 1)!
    const b = change(a, 'b', { type: 'share', sheet: second }, 2)!
    expect(project(b, 'a').other).toEqual(second)
    expect(order(['OBC'], 'work')).toEqual(order(['SZD'], 'work'))
  })
})

it('для каждой пары предпочтений в примере есть свой шаг независимо от порядка участников', () => {
  for (const [k, i] of [['friends', 0], ['family', 6], ['work', 5]] as const) {
    for (const lang of ['ru', 'en']) {
      const plans = new Set<string>()
      for (const left of [0, 1, 2]) {
        for (const right of [0, 1, 2]) {
          const a = { ...sheet, answers: Array(COUNT).fill(left) }
          const b = { ...sheet, answers: Array(COUNT).fill(right) }
          const plan = reading(a, b, i, lang, k).plan
          expect(plan).toBe(reading(b, a, i, lang, k).plan)
          plans.add(plan)
        }
      }
      expect(plans.size).toBe(6)
    }
  }
})
it('различает благодарность за помощь и за предложенный способ работы', () => {
  expect(thanksFromMe('work', 5, true)).toBe(true)
  expect(thanksFromMe('work', 10, true)).toBe(false)
  expect(thanksFromMe('family', 6, false)).toBe(false)
  expect(thanksFromMe('friends', 0, true)).toBe(true)
})
