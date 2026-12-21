import { describe, expect, it } from 'vitest'
import type { Point } from './model'
import { axes } from './overlay'
import type { TeamMember } from './team-analysis'
import { teamDelta } from './team-delta'

function team(variant: string, size: number, ...scales: [Point['code'], (number | null)[]][]): TeamMember[] {
  return Array.from({ length: size }, (_, index) => ({
    id: index === 0 ? 'owner' : `${variant}-${index}`,
    name: index === 0 ? 'Владелец' : `Контакт ${index}`,
    scores: scales.flatMap(([code, values]) => {
      const score = values[index]
      return typeof score !== 'number' ? [] : [{ code, score }]
    }),
  }))
}

describe('AT-227 · сравнение двух составов', () => {
  it('замечает переход от общей опоры к двум полюсам при равных средних', () => {
    const before = team('before', 4, ['OBC', [88, 50, 51, 51]])
    const after = team('after', 4, ['OBC', [88, 29, 32, 91]])

    expect(teamDelta(before, after, 'ru')).toMatchObject([{
      code: 'OBC',
      kind: 'pattern',
      before: { min: 50, max: 88, measured: 4, total: 4, pattern: { kind: 'shared' } },
      after: { min: 29, max: 91, measured: 4, total: 4, pattern: { kind: 'split' } },
      explanation: expect.stringMatching(/рабоч/),
    }])
    expect(teamDelta(before, after, 'en')[0].explanation).not.toMatch(/[а-яё]/i)
  })

  it('сохраняет вывод при перестановке, а баллы паттерна следуют за участниками', () => {
    const before = team('before', 4, ['HUM', [85, 79, 70, 68]], ['ANT', [85, 58, 60, 59]])
    const after = team('after', 4, ['HUM', [85, 90, 15, 20]], ['ANT', [85, 12, 91, 18]])
    const meaning = (rows: ReturnType<typeof teamDelta>) =>
      rows.map(({ before: left, after: right, ...row }) => ({
        ...row,
        before: { ...left, pattern: left.pattern?.kind },
        after: { ...right, pattern: right.pattern?.kind },
      }))
    const reordered = teamDelta([...before].reverse(), [...after].reverse(), 'ru')

    expect(meaning(reordered)).toEqual(meaning(teamDelta(before, after, 'ru')))
    expect(reordered.find(({ code }) => code === 'HUM')?.after.pattern?.scores).toEqual([20, 15, 90, 85])
  })

  it('сохраняет измеренный ноль и отсутствие данных для всего второго состава', () => {
    const before = team('before', 4, ['HUM', [null, 0, -1, NaN]])
    const after = team('after', 3, ['HUM', [null, Infinity, 101]])

    expect(teamDelta(before, after, 'ru')).toEqual([{
      code: 'HUM',
      kind: 'coverage',
      before: { min: 0, max: 0, measured: 1, total: 4 },
      after: { min: null, max: null, measured: 0, total: 3 },
      explanation: expect.stringMatching(/пропуск/),
    }])
  })

  it('не интерпретирует контраст при пропуске, даже если часть состава образует два полюса', () => {
    const before = team('before', 5, ['HUM', [85, 79, 85, 80, 75]])
    const after = team('after', 5, ['HUM', [85, 0, 8, 91, null]])

    expect(teamDelta(before, after, 'ru')).toMatchObject([{
      code: 'HUM',
      kind: 'coverage',
      before: { pattern: { kind: 'shared' } },
      after: { min: 0, max: 91, measured: 4, total: 5 },
    }])
    expect(teamDelta(before, after, 'ru')[0].after.pattern).toBeUndefined()
  })

  it('показывает исчезновение наблюдения при полном покрытии', () => {
    const before = team('before', 4, ['OBC', [55, 53, 50, 57]])
    const after = team('after', 4, ['OBC', [55, 39, 50, 57]])

    expect(teamDelta(before, after, 'ru')).toMatchObject([{
      code: 'OBC',
      kind: 'pattern',
      before: { pattern: { kind: 'shared' } },
      after: { min: 39, max: 57, measured: 4, total: 4 },
    }])
    expect(teamDelta(before, after, 'ru')[0].after.pattern).toBeUndefined()
  })

  it('выводит смены наблюдений, заметный диапазон, пропуски и малые сдвиги в таком порядке', () => {
    const before = team('before', 4, ['HUM', [72, 70, 69, 74]], ['ANT', [30, 40, 35, 34]], ['DIR', [
      null,
      25,
      35,
      null,
    ]], ['OBC', [0, 5, 5, 5]])
    const after = team('after', 4, ['HUM', [72, 73, 30, 31]], ['ANT', [30, 59, 35, 25]], ['DIR', [null, 10, 85, 25]], [
      'OBC',
      [0, 6, 6, 6],
    ])
    const result = teamDelta(before, after, 'ru')

    expect(result.map(({ code, kind }) => [code, kind])).toEqual([
      ['HUM', 'pattern'],
      ['ANT', 'range'],
      ['DIR', 'coverage'],
      ['OBC', 'same'],
    ])
    expect(result[3]).toMatchObject({ before: { max: 5 }, after: { max: 6 } })
    expect(result[3].explanation).toMatch(/существенн/i)
  })

  it('учитывает сдвиг дробного балла ровно на пороге, даже когда ширина диапазона не меняется', () => {
    const before = team('before', 3, ['OBC', [34, 12.3, 44.1]])
    const after = team('after', 3, ['OBC', [34, 32.3, 64.1]])

    expect(teamDelta(before, after, 'ru')).toMatchObject([{
      code: 'OBC',
      kind: 'range',
      explanation: expect.stringMatching(/к более высоким баллам/),
    }])
  })

  it('сохраняет каждую ось радара и триад ровно один раз при измеренном нуле у всех', () => {
    const codes = [...new Set([...axes('all'), ...axes('both')])]
    const members = team('before', 3, ...codes.map((code): [Point['code'], number[]] => [code, [0, 0, 0]]))
    const result = teamDelta(members, members, 'ru')

    expect(result.map(({ code }) => code)).toEqual(codes)
    expect(result.every(({ kind, before }) => kind === 'same' && before.min === 0 && before.measured === 3)).toBe(true)
  })

  it('поддерживает 3–8 участников в каждом составе', () => {
    const min = team('before', 3, ['HUM', [60, 60, 60]])
    const max = team('after', 8, ['HUM', Array<number>(8).fill(60)])

    expect(teamDelta(min, max, 'ru')).toMatchObject([{
      kind: 'same',
      before: { measured: 3, total: 3 },
      after: { measured: 8, total: 8 },
    }])
    expect(teamDelta(min.slice(0, 2), max, 'ru')).toEqual([])
    expect(teamDelta(min, [...max, { id: 'extra', name: 'Ещё один контакт', scores: [] }], 'ru')).toEqual([])
  })
})
