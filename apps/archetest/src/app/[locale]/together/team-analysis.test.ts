import { describe, expect, it } from 'vitest'
import { analyse } from './interactions'
import type { Point } from './model'
import { analyseTeam, type TeamMember } from './team-analysis'

function member(id: string, scores: Partial<Record<Point['code'], number>>): TeamMember {
  return {
    id,
    name: id.toUpperCase(),
    scores: Object.entries(scores).map(([code, score]) => ({ code: code as Point['code'], score })),
  }
}

const first = member('a', { OBC: 83, HUM: 22, ANT: 35, KAN: 66, AVD: 77 })
const second = member('b', { OBC: 31, HUM: 87, ANT: 21, KAN: 82, DIR: 84 })
const third = member('c', { OBC: 24, HUM: 38, ANT: 81, KAN: 54, MAC: 67 })
const team = [first, second, third]

describe('Командный разбор готовых профилей', () => {
  it('раскрывает взаимодействие двух разных шкал, если ведущая общая уже объяснена для троих', () => {
    const result = analyseTeam([
      member('a', { KAN: 100, OBC: 74 }),
      member('b', { KAN: 69, MAC: 67 }),
      member('c', { KAN: 80 }),
    ], 'ru')
    expect(result.shared?.points[0].code).toBe('KAN')
    expect(result.pairs[0].insight.title).toBe('Что входит в сдачу работы')
    expect(result.pairs[1].insight.left.code).toBe('KAN')
  })

  it('предлагает каждому действие с репликой и показывает общую шкалу, возможность и риск', () => {
    const result = analyseTeam(team, 'ru')

    expect(result.contributions.map(({ member, point }) => [member.id, point.code])).toEqual([
      ['a', 'OBC'],
      ['b', 'HUM'],
      ['c', 'ANT'],
    ])
    for (const { title, action, phrase } of result.contributions) {
      expect(title).toMatch(/[а-я]/i)
      expect(action).toMatch(/[а-я]/i)
      expect(phrase).toMatch(/[а-я]/i)
    }
    expect(result.shared).toMatchObject({
      points: [66, 82, 54].map((score) => ({ code: 'KAN', score })),
      title: expect.any(String),
      plus: expect.any(String),
      risk: expect.any(String),
      step: expect.any(String),
    })
    expect(result.pairs).toHaveLength(3)
    expect(result.pairs[0]).toEqual({
      left: first,
      right: second,
      insight: analyse(first.scores, second.scores, 'work', 'ru')[0],
    })
  })

  it('сохраняет результат при перестановке участников и переносит действия вместе с профилем', () => {
    const initial = analyseTeam(team, 'ru')
    const reordered = analyseTeam([third, first, second], 'ru')
    expect(reordered.contributions).toEqual([
      initial.contributions[2],
      initial.contributions[0],
      initial.contributions[1],
    ])
    expect(reordered.shared?.points.map(({ score }) => score)).toEqual([54, 66, 82])
    expect(reordered.shared?.title).toBe(initial.shared?.title)
    expect(reordered.pairs.find(({ left, right }) => left === first && right === second)).toEqual(initial.pairs[0])
    const before = initial.pairs.find(({ left, right }) => left === first && right === third)?.insight
    expect(reordered.pairs.find(({ left, right }) => left === third && right === first)?.insight).toMatchObject({
      title: before?.title,
      left: before?.right,
      right: before?.left,
      mine: before?.theirs,
      theirs: before?.mine,
    })

    const swapped = analyseTeam([
      { ...first, scores: third.scores },
      second,
      { ...third, scores: first.scores },
    ], 'ru')
    expect(swapped.contributions.map(({ member, point }) => [member.id, point.code])).toEqual([
      ['a', 'ANT'],
      ['b', 'HUM'],
      ['c', 'OBC'],
    ])
  })

  it('убирает выводы о составе из троих при отзыве профиля и заново проверяет общую шкалу', () => {
    const original = [first, second, member('c', { OBC: 24, ANT: 81 })]
    expect(analyseTeam(original, 'ru').shared).toBeNull()

    const withdrawn = analyseTeam(original.slice(0, 2), 'ru')
    expect(withdrawn.contributions).toEqual([])
    expect(withdrawn.pairs.map(({ left, right }) => [left.id, right.id])).toEqual([['a', 'b']])
    expect(withdrawn.shared?.points).toEqual([{ code: 'KAN', score: 66 }, { code: 'KAN', score: 82 }])
    expect(analyseTeam([first], 'ru')).toEqual({ contributions: [], shared: null, patterns: [], pairs: [] })
  })

  it('использует измеренный ноль для сравнения и игнорирует пропуск и недопустимые числа', () => {
    const a = member('a', { OBC: 70, FAI: 86, KAN: -1 })
    const b = member('b', { OBC: 0, FAI: 79, KAN: Infinity })
    const c = member('c', { OBC: 0, FAI: 74, KAN: 101, DIR: NaN })
    const withZeroes = analyseTeam([a, b, c], 'ru')
    expect(withZeroes.contributions[0].point.code).toBe('OBC')
    expect(withZeroes.shared?.points.map(({ code }) => code)).toEqual(['FAI', 'FAI', 'FAI'])

    const missingOBC = analyseTeam([a, b, member('c', { FAI: 74 })], 'ru')
    expect(missingOBC.contributions[0].point.code).toBe('FAI')
    expect(missingOBC).toMatchObject({ shared: withZeroes.shared })

    expect(analyseTeam([member('a', { OBC: NaN }), member('b', { OBC: 110 })], 'ru').pairs).toEqual([])
    expect(analyseTeam([member('a', { OBC: 80 }), member('b', { OBC: 0 })], 'ru').pairs[0]?.insight.right.score).toBe(0)
    expect(analyseTeam([member('a', { OBC: 80 }), member('b', {})], 'ru').pairs).toEqual([])
  })

  it('не назначает разные роли при равенстве и даёт общий шаг при малом разбросе', () => {
    const crowded = [member('a', { HUM: 56 }), member('b', { HUM: 56 }), member('c', { HUM: 55 })]
    const { contributions, shared } = analyseTeam(crowded, 'en')
    expect(contributions).toHaveLength(3)
    expect(new Set(contributions.map(({ action }) => action)).size).toBe(1)
    expect(contributions[0].phrase).toMatch(/[a-z]/i)
    expect(shared?.points.map(({ score }) => score)).toEqual([56, 56, 55])
    expect(shared?.step).toMatch(/[a-z]/i)
    expect(analyseTeam(crowded.map((peer) => member(peer.id, { HUM: 39 })), 'en')).toEqual({
      contributions: [],
      shared: null,
      patterns: [],
      pairs: [],
    })
  })

  it('меняет предложения для другой команды и пересчитывает общий сюжет при изменении светлой и тёмной триад', () => {
    const adapt = (faith: number, strategy: number) => [
      member('a', { DIR: 83, SZT: 13, INA: 0, FAI: faith, MAC: strategy }),
      member('b', { DIR: 30, SZT: 86, INA: 36, FAI: faith + 1, MAC: strategy + 1 }),
      member('c', { DIR: 27, SZT: 33, INA: 89, FAI: faith + 5, MAC: strategy + 5 }),
    ]
    const light = analyseTeam(adapt(62, 48), 'en')
    const dark = analyseTeam(adapt(48, 62), 'en')
    expect(light.contributions.map(({ point }) => point.code)).toEqual(['DIR', 'SZT', 'INA'])
    expect(light.shared?.points.map(({ code }) => code)).toEqual(['FAI', 'FAI', 'FAI'])
    expect(dark.shared?.points.map(({ code }) => code)).toEqual(['MAC', 'MAC', 'MAC'])
    expect(dark.shared?.step).not.toBe(light.shared?.step)
  })
})
