import { describe, expect, it } from 'vitest'
import type { Point } from './model'
import type { TeamMember } from './team-analysis'
import { teamPatterns } from './team-patterns'
import { teamPractices } from './team-practices'

function team(...scales: [Point['code'], (number | null)[]][]): TeamMember[] {
  return Array.from({ length: 4 }, (_, index) => ({
    id: String(index),
    name: `Участник ${index + 1}`,
    scores: scales.flatMap(([code, scores]) => {
      const score = scores[index]
      return score === null ? [] : [{ code, score }]
    }),
  }))
}

describe('AT-224 · эксперименты для команды', () => {
  it('подбирает все шесть рабочих сценариев по наблюдениям радара и триад в обеих локалях', () => {
    const members = team(
      ['INA', [66, 62, 65, 69]],
      ['HYI', [16, 21, 86, 92]],
      ['KAN', [72, 81, 75, 77]],
      ['DIR', [20, 25, 91, 96]],
      ['AVD', [60, 61, 68, 65]],
      ['OBC', [0, 9, 85, 89]],
    )
    const patternsRu = teamPatterns(members, 'ru')
    const ru = teamPractices(patternsRu, 'ru')
    const en = teamPractices(teamPatterns(members, 'en'), 'en')

    expect(Object.fromEntries(ru.map(({ id, pattern }) => [id, [pattern.code, pattern.kind]]))).toEqual({
      tasks: ['INA', 'shared'],
      meetings: ['HYI', 'split'],
      decisions: ['KAN', 'shared'],
      feedback: ['DIR', 'split'],
      conflict: ['AVD', 'shared'],
      release: ['OBC', 'split'],
    })
    expect(en.map(({ id }) => id)).toEqual(ru.map(({ id }) => id))
    for (const [index, practice] of ru.entries()) {
      expect(patternsRu.includes(practice.pattern)).toBe(true)
      for (const field of ['title', 'action', 'check', 'sign'] as const) {
        expect(practice[field]).toMatch(/[а-я]/i)
        expect(en[index][field]).toMatch(/[a-z]/i)
        expect(en[index][field]).not.toMatch(/[а-я]/i)
      }
      expect(practice.check).toMatch(/например/i)
      expect(en[index].check).toMatch(/for example/i)
    }
  })

  it('предлагает разные действия при общем KAN и двух полюсах KAN', () => {
    const [shared] = teamPractices(teamPatterns(team(['KAN', [50, 55, 55, 60]]), 'ru'), 'ru')
    const [split] = teamPractices(teamPatterns(team(['KAN', [15, 20, 90, 95]]), 'ru'), 'ru')

    expect(shared).toMatchObject({ id: 'decisions', pattern: { code: 'KAN', kind: 'shared' } })
    expect(split).toMatchObject({ id: 'decisions', pattern: { code: 'KAN', kind: 'split' } })
    expect(shared.action).not.toBe(split.action)
  })

  it('берёт первое подходящее наблюдение на процесс и пересчитывает подбор после смены состава', () => {
    const members = team(['INA', [65, 64, 66, 67]], ['FAI', [83, 85, 80, 81]], ['HYI', [17, 20, 87, 90]])
    const practices = (list: TeamMember[]) => teamPractices(teamPatterns(list, 'ru'), 'ru')

    expect(practices(members)).toMatchObject([
      { id: 'tasks', pattern: { code: 'FAI', kind: 'shared' } },
      { id: 'meetings', pattern: { code: 'HYI', kind: 'split' } },
    ])
    expect(practices([...members].reverse()).map(({ action }) => action)).toEqual(
      practices(members).map(({ action }) => action),
    )
    expect(practices(members.slice(0, 3))).toMatchObject([{ id: 'tasks', pattern: { code: 'FAI' } }])
    expect(practices(members.slice(0, 2))).toEqual([])
  })

  it('не добавляет эксперимент без наблюдения, в том числе при пропусках или неподходящих баллах', () => {
    expect(teamPractices([], 'ru')).toEqual([])
    const members = team(['OBC', [59, 60, 58, null]], ['DIR', [0, 19, 38, 57]], ['KAN', [10, 12, 15, 18]])
    expect(teamPractices(teamPatterns(members, 'ru'), 'ru')).toEqual([])
  })
})
