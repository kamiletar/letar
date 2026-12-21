import { describe, expect, it } from 'vitest'
import { computeScoresCore, confidenceFromCount } from '../_lib/scoring-core'
import type { Point } from './model'
import { snapshot } from './snapshot'
import type { TeamMember } from './team-analysis'
import { teamPatterns } from './team-patterns'

function team(scale: Point['code'], scores: (number | null)[]): TeamMember[] {
  return scores.map((score, index) => ({
    id: String(index),
    name: `Участник ${index + 1}`,
    scores: score === null ? [] : [{ code: scale, score }],
  }))
}

describe('AT-223 · наблюдения о составе', () => {
  it('различает общую опору и два полюса при одинаковом среднем', () => {
    expect(teamPatterns(team('OBC', [50, 55, 55, 60]), 'ru')).toMatchObject([
      { code: 'OBC', kind: 'shared', min: 50, max: 60, spread: 10, coverage: { measured: 4, total: 4 } },
    ])
    expect(teamPatterns(team('OBC', [15, 20, 90, 95]), 'ru')).toMatchObject([
      { code: 'OBC', kind: 'split', min: 15, max: 95, spread: 80, lowerCount: 2, upperCount: 2 },
    ])
    expect(teamPatterns(team('OBC', [40, 44, 80, 84]), 'ru')).toMatchObject([{ kind: 'split' }])
  })

  it('при частичном покрытии считает ноль, а пропуски оставляет на местах участников', () => {
    const members = team('ANT', [0, NaN, 56, 8, 60])
    expect(teamPatterns(members, 'ru')).toMatchObject([
      {
        code: 'ANT',
        kind: 'split',
        min: 0,
        spread: 60,
        coverage: { measured: 4, total: 5 },
        scores: [0, null, 56, 8, 60],
        points: [0, 56, 8, 60].map((score) => ({ code: 'ANT', score })),
      },
    ])
    expect(teamPatterns(team('ANT', [0, null, 56, 8, 60, -1]), 'ru')).toEqual([])
    expect(teamPatterns(team('ANT', [0, 0, 0, 0]), 'ru')).toEqual([])
    expect(teamPatterns(team('HUM', [85, 91, Infinity, 82, 101]), 'ru')).toEqual([])
  })

  it('проверяет границы порогов и отличает два полюса от одного выброса или плавного разброса', () => {
    expect(teamPatterns(team('NAR', [40, 40, 79]), 'ru')).toMatchObject([{ kind: 'shared' }])
    expect(teamPatterns(team('NAR', [40, 40, 80]), 'ru')).toMatchObject([{ kind: 'varied' }])
    expect(teamPatterns(team('KAN', [100, 57.6, 69.2, 55.9, 87.2, 100, 100, 100]), 'ru')).toMatchObject([
      { kind: 'varied', min: 55.9, max: 100, coverage: { measured: 8, total: 8 } },
    ])
    expect(teamPatterns(team('NAR', [39, 40, 40]), 'ru')).toEqual([])
    expect(teamPatterns(team('NAR', [20, 25, 45, 50]), 'ru')).toMatchObject([{ kind: 'split' }])
    expect(teamPatterns(team('NAR', [20, 25, 44, 50]), 'ru')).toEqual([])
    expect(teamPatterns(team('NAR', [0, 68, 69, 93]), 'ru')).toEqual([])
    expect(teamPatterns(team('NAR', [0, 20, 40, 60]), 'ru')).toEqual([])
    expect(teamPatterns(team('NAR', [15, null, 20, 24, null, 85, 90, 95]), 'ru')).toMatchObject([
      { kind: 'split', coverage: { measured: 6, total: 8 } },
    ])
  })

  it('использует только опубликованные баллы, прошедшие порог качества снимка', () => {
    const values = [0, 8, 60, 65, 98]
    const profiles = team('MAC', values).map((member, index) => {
      const quiz = computeScoresCore([])
      const answered = index === 4 ? 4 : 5
      quiz.normalized.MAC = values[index]
      quiz.relevantCounts.MAC = answered
      quiz.confidence.MAC = confidenceFromCount(answered)
      return { ...member, scores: snapshot(quiz).scores }
    })
    expect(teamPatterns(profiles, 'ru')).toMatchObject([
      { kind: 'split', scores: [0, 8, 60, 65, null], coverage: { measured: 4, total: 5 } },
    ])
  })

  it('показывает радар и триады в одном результате, включая не более одного сюжета на шкалу', () => {
    const members = team('HUM', [74, 70, 72, 71]).map((member, index): TeamMember => ({
      ...member,
      scores: [
        ...member.scores,
        { code: 'OBC', score: [60, 62, 59, 63][index] },
        { code: 'DIR', score: [25, 88, 21, 90][index] },
        { code: 'ANT', score: [88, 18, 82, 20][index] },
        { code: 'KAN', score: [41, 40, 42, 43][index] },
        { code: 'ASD', score: 95 },
      ],
    }))
    const result = teamPatterns(members, 'ru')
    expect(result.map(({ code, kind }) => [code, kind])).toEqual([
      ['HUM', 'shared'],
      ['DIR', 'split'],
      ['OBC', 'shared'],
      ['ANT', 'split'],
      ['KAN', 'shared'],
    ])
    expect(result).toEqual(
      teamPatterns(members, 'en').map((row, index) => ({
        ...row,
        title: result[index].title,
        basis: result[index].basis,
        alternative: result[index].alternative,
        plus: result[index].plus,
        risk: result[index].risk,
        step: result[index].step,
      })),
    )
    for (const lang of ['ru', 'en']) {
      for (const { title, basis, alternative, plus, risk, step } of teamPatterns(members, lang)) {
        for (const value of [title, basis, alternative, plus, risk, step]) {
          expect(value).toMatch(lang === 'ru' ? /[а-я]/i : /[a-z]/i)
          if (lang === 'en') { expect(value).not.toMatch(/[а-яё]/i) }
        }
      }
    }
  })

  it('сохраняет выводы после перестановки, но учитывает отзыв и границы состава', () => {
    const members = team('FAI', [95, 0, 40, 88, 8, 91, 0, 3])
    const stableView = (list: TeamMember[]) =>
      teamPatterns(list, 'en').map(({ scores: _scores, points: _points, ...row }) => row)
    expect(stableView(members)).toEqual(stableView([...members].reverse()))
    expect(teamPatterns(members, 'en')).toMatchObject([{ kind: 'split', lowerCount: 5, upperCount: 3 }])
    expect(teamPatterns(members.slice(0, 3), 'en')).toEqual([])
    expect(teamPatterns(team('FAI', [45, 60]), 'en')).toEqual([])
    expect(teamPatterns(team('FAI', Array(9).fill(50)), 'en')).toEqual([])
    expect(teamPatterns(team('FAI', [66, 82, 54]), 'en')).toMatchObject([
      { kind: 'shared', coverage: { measured: 3, total: 3 } },
    ])
  })
})
