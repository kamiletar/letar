import { describe, expect, it } from 'vitest'
import type { QuizQuestionDTO } from '../_actions/quiz.action'
import { computeClientRelevantCounts, computeClientScores } from './client-scoring'
import { getPersonalCharacterTraits, getProfileScale, isPreliminaryScale } from './profile-sections'
import { buildResultReport } from './result-report'
import { BANK_SCORING_DATA, computeActualMax } from './scoring-core'

describe('Личные шкалы о повседневном опыте', () => {
  const codes = ['RES_PHYS', 'RES_AFF', 'SPEC_INT'] as const
  const scores = { RES_PHYS: 0, RES_AFF: 60, SPEC_INT: 90 }
  const counts = { RES_PHYS: 10, RES_AFF: 15, SPEC_INT: 11 }
  it('показывает проверенное покрытие, без ведущей роли и ярлыков', () => {
    const rows = buildResultReport({ locale: 'ru', scores, relevantCounts: counts })
    expect(rows).toHaveLength(30)
    for (const code of codes) {
      const row = rows.find((x) => x.code === code)!
      expect(row).toMatchObject({ score: scores[code], answered: counts[code], beta: false })
      expect(isPreliminaryScale(row)).toBe(code !== 'RES_AFF')
      expect(row.description).not.toMatch(/эксперимент|бета/i)
    }
    expect(getPersonalCharacterTraits(scores, counts).leaders).toHaveLength(0)
  })
  it('без счётчиков старый балл не заменяет наблюдение, ноль и пропуск различаются', () => {
    for (const c of codes) {
      expect(getProfileScale(c, scores, null).score).toBeNull()
      expect(getProfileScale(c, scores, { [c]: 0 }).score).toBeNull()
      expect(getProfileScale(c, {}, counts).score).toBeNull()
    }
    expect(getProfileScale('RES_PHYS', scores, counts).score).toBe(0)
  })
  it('в гостевой порции общий вопрос считает покрытие обеих осей даже при нуле', () => {
    const questions = [{
      id: 'day',
      options: [{ scoring: { RES_PHYS: 3 } }, { scoring: { RES_AFF: 1 } }, { scoring: {} }],
    }, { id: 'focus', options: [{ scoring: { SPEC_INT: 2 } }, { scoring: { SPEC_INT: 1 } }] }] as QuizQuestionDTO[]
    const answers = new Map([['day', 1], ['focus', 1]])
    expect(computeClientScores(answers, questions)).toMatchObject({ RES_PHYS: 0, RES_AFF: 100, SPEC_INT: 50 })
    expect(computeClientRelevantCounts(answers, questions)).toMatchObject({ RES_PHYS: 1, RES_AFF: 1, SPEC_INT: 1 })
  })
  it('границы трёх шкал сверены по активным максимумам банка', () => {
    const orders = Array.from({ length: 30 }, (_, i) => 2096 + i)
    expect(codes.map((c) => computeActualMax(c, orders, BANK_SCORING_DATA))).toEqual([30, 37, 32])
  })
})
