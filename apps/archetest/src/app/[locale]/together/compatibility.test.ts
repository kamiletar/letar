import { expect, it } from 'vitest'
import type { QuizScores } from '../_lib/scoring-core'
import { change, command, createState, project } from './model'
import { snapshot } from './snapshot'

it('друзья уточняют ситуации без анкеты, не меняя профиль', () => {
  const one = change(createState('couple', '123456'), 'a', { type: 'friend' }, 0)!
  expect(project(one, 'b').other).toBeNull()
  expect(change(one, 'a', { type: 'friend' }, 0)).toBeNull()
  const both = change(one, 'b', { type: 'friend' }, 0)!
  const updated = change(both, 'a', { type: 'answer', index: 5, value: 0 }, 2)!
  expect(project(updated, 'b').pending).toEqual([5])
  expect(project(updated, 'b').other?.answers[5]).toBeNull()
  const answered = change(updated, 'b', { type: 'answer', index: 5, value: 1 }, 3)!
  expect(project(answered, 'b').other?.answers[5]).toBe(0)
  expect(change(answered, 'b', { type: 'withdraw' }, 4)).toBeNull()
  expect(change(createState('work', '1'), 'a', { type: 'friend' }, 0)).toBeNull()
  expect(command.safeParse({ type: 'friend', scores: [1] }).success).toBe(false)
})
it('оставляет честный ноль, пропускает непокрытые и экспериментальные оси', () => {
  const scores = {
    normalized: { SZD: 0, PAR: 21, RES_AFF: 100 },
    relevantCounts: { SZD: 20, PAR: 1, RES_AFF: 20 },
  } as unknown as QuizScores
  expect(snapshot(scores)).toEqual({ traits: [], scores: [{ code: 'SZD', score: 0 }] })
})
it('практика связи доступна без 11 ответов, только после выбора обоих', () => {
  const one = change(createState('couple', '123456'), 'a', { type: 'friend' }, 0)!
  const pair = change(one, 'b', { type: 'friend' }, 0)!
  const action = { type: 'propose', index: 11, text: '' } as const
  expect(change(pair, 'a', action, 0)).toBeNull()
  const host = change(pair, 'a', { type: 'contact', value: 'message' }, 0)!
  expect(project(host, 'b').other?.contact).toBeUndefined()
  const both = change(host, 'b', { type: 'contact', value: 'initiate' }, 0)!
  const planned = change(both, 'b', action, 0)!
  expect(planned.plan?.index).toBe(11)
  expect(change(planned, 'a', { type: 'contact', value: null }, 0)?.plan).toBeNull()
})
it('сохраняет ранее открытые ответы и практику при добавлении старой пары в друзья', () => {
  const before = createState('family', '123456')
  const sheet = { traits: [], guesses: null, answers: Array(11).fill(1) }
  const a = change(before, 'a', { type: 'share', sheet }, 0)!
  const b = change(a, 'b', { type: 'share', sheet }, 1)!
  const planned = change(b, 'a', { type: 'propose', index: 0, text: 'Поговорим утром' }, 2)!
  const request = change(planned, 'a', { type: 'friend' }, 3)!
  expect(project(request, 'b').friend).toBe('a')
  expect(project(request, 'b').other?.scores).toBeUndefined()
  const pair = change(request, 'b', { type: 'friend' }, 4)!
  expect(project(pair, 'a')).toMatchObject({ friend: 'live', other: { answers: sheet.answers }, plan: planned.plan })
  const clarified = change(pair, 'b', { type: 'answer', index: 0, value: null }, 5)!
  expect(project(clarified, 'a').plan).toBeNull()
  expect(project(clarified, 'a').other?.answers[0]).toBeNull()
})
it('у отозванного сравнения черновики не публикуются при переходе в друзья', () => {
  const sheet = { traits: [], guesses: null, answers: Array(11).fill(2) }
  const a = change(createState('couple', '123456'), 'a', { type: 'share', sheet }, 0)!
  const b = change(a, 'b', { type: 'share', sheet }, 1)!
  const withdrawn = change(b, 'a', { type: 'withdraw' }, 2)!
  const request = change(withdrawn, 'a', { type: 'friend' }, 3)!
  const pair = change(request, 'b', { type: 'friend' }, 4)!
  expect(project(pair, 'a').pending).toEqual([])
  expect(project(pair, 'b').mine?.answers).toEqual(Array(11).fill(null))
})
