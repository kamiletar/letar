import { describe, expect, it } from 'vitest'
import { change, command, createState, type Move, type Pair, project, type Sheet, type Side } from './model'

import { order, reading, relation, support, topic } from './topics'
const mine: Sheet = {
  traits: ['OBC'],
  answers: [0, 1, 2, 0, 1, 0, 1, 2, 1, 0, 1],
  guesses: [0, 1, 2, 1, 0, 1, 0, 1, 0, 1, 0],
}
const other: Sheet = { traits: ['SZD'], answers: mine.answers.map((x) => x === 0 ? 1 : 0), guesses: null }
function move(pair: Pair, side: Side, action: Move) {
  return change(pair, side, action, 100)!
}
function submitted() {
  const pair = createState('home', '123456')
  return move(pair, 'a', { type: 'share', sheet: mine })
}
describe('обмен двух профилей', () => {
  it('до второго согласия нет даже подсказки о выборе первой стороны', () => {
    const state = submitted()
    expect(project(state, 'b').other).toBeNull()
    expect(JSON.stringify(project(state, 'b'))).not.toContain('OBC')
    const both = move(state, 'b', { type: 'share', sheet: other })
    expect(project(both, 'b').other).toEqual({ ...mine, guesses: null })
    expect(project(both, 'a').other).toEqual(other)
    const closed = move(both, 'a', { type: 'withdraw' })
    expect(project(closed, 'b').other).toBeNull()
    expect(project(move(closed, 'a', { type: 'share', sheet: mine }), 'a').other).toBeNull()
  })
  it('отсекает произвольные коды, пустые листы, лишние поля и подмену ответов', () => {
    for (
      const sheet of [{ ...mine, traits: ['INA'] }, { ...mine, answers: Array(11).fill(null) }, {
        ...mine,
        name: 'foo',
      }, { ...mine, answers: [4] }]
    ) {
      expect(command.safeParse({ type: 'share', sheet }).success).toBe(false)
    }
    expect(command.safeParse({ type: 'share', sheet: mine }).success).toBe(true)
    expect(change(submitted(), 'a', { type: 'share', sheet: other }, 0)).toBeNull()
  })
  it('открывает догадки только по обоюдному выбору и для общих тем', () => {
    const pair = move(submitted(), 'b', {
      type: 'share',
      sheet: { ...other, answers: [null, ...other.answers.slice(1)], guesses: mine.guesses },
    })
    expect(project(pair, 'b').other?.answers[0]).toBeNull()
    expect(project(pair, 'b').other?.guesses?.slice(0, 2)).toEqual([null, 1])
  })
})

it('порядок персональный, но индексы и чтение пары одинаковы на обоих языках', () => {
  for (const kind of ['home', 'couple'] as const) {
    const ids = order(['OBC'], kind)
    expect(new Set(ids).size).toBe(11)
    expect(order(['SZD'], kind)).not.toEqual(ids)
    for (const id of ids) {
      for (const lang of ['ru', 'en']) {
        const item = topic(id, lang, kind)
        expect(reading(mine, other, id, lang, kind)).toEqual(reading(other, mine, id, lang, kind))
        expect(item.answers.length).toBe(3)
        expect(item.thanks.length).toBe(3)
      }
      expect(relation(mine, other, id, kind)).toBe(relation(other, mine, id, kind))
      expect(relation(mine, mine, id, kind)).toBe('alike')
      expect(relation(mine, { ...other, answers: Array(11).fill(null) }, id, kind)).toBe('missing')
    }
  }
  expect(support(mine, mine)?.match).toBe(true)
  expect(support(mine, other)?.match).toBe(false)
})

it('правка снимает оба согласия, отклик доступен через неделю и скрыт до взаимности', () => {
  const both = move(submitted(), 'b', { type: 'share', sheet: other })
  const proposed = move(both, 'b', { type: 'propose', index: 2, text: '' })
  const accepted = move(proposed, 'a', { type: 'accept' })
  const revised = move(accepted, 'b', { type: 'propose', index: 2, text: 'Завтрак в 10' })
  expect(project(revised, 'a').agreed).toBe(false)
  const active = move(move(revised, 'a', { type: 'accept' }), 'b', { type: 'accept' })
  expect(change(active, 'a', { type: 'review', value: 'helped' }, 101)).toBeNull()
  const later = active.plan!.until!
  const one = change(active, 'a', { type: 'review', value: 'helped' }, later)!
  expect(project(one, 'b').partnerReview).toBeNull()
  const two = change(one, 'b', { type: 'review', value: 'change' }, later)!
  expect(project(two, 'a').partnerReview).toBe('change')
  expect(move(two, 'b', { type: 'stop' }).plan).toBeNull()
})

it('две субботы и пауза учитывают предпочтения при тех же профилях', () => {
  const early = { ...mine, answers: Array(11).fill(0) }
  const spontaneous = { ...mine, answers: Array(11).fill(1) }
  expect(reading(early, early, 2, 'ru', 'home').plan).toContain('четверг')
  expect(reading(spontaneous, spontaneous, 2, 'ru', 'home').plan).toContain('одну идею')
  expect(reading(spontaneous, early, 2, 'ru', 'home').plan).toContain('в 11')
  expect(reading(early, early, 5, 'ru', 'home').insight).toContain('первого шага')
})
