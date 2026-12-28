// @vitest-environment node
import { TOTAL_QUESTIONS } from '@/app/[locale]/_data/bank-stats'
import { matchesActiveBankV5 } from '@/app/[locale]/_data/bank-v5'
import { QUESTION_BANK_VERSION } from '@/app/[locale]/_data/question-bank-version'
import { computeClientRelevantCounts, computeClientScores } from '@/app/[locale]/_lib/client-scoring'
import { buildQuizBankProgress } from '@/app/[locale]/_lib/quiz-bank-progress'
import {
  BANK_SCORING_DATA,
  BANK_V4_SCORING_DATA_V2,
  computeScoresCore,
  type QuizOptionData,
} from '@/app/[locale]/_lib/scoring-core'
import { comparableBankVersions } from '@/app/[locale]/_lib/session-average'
import { makeGuideInput } from '@/app/[locale]/guide/guide-input'
import { describe, expect, it } from 'vitest'
import { buildDepthPilot } from '../../scripts/bank-depth'
import { loadBankV3Rows, planBankV4 } from '../../scripts/bank-v4-upgrade'
import { planBankV5 } from '../../scripts/bank-v5-upgrade'

describe('AT-274 · расширение банка без перезаписи ответов', () => {
  const baseline = loadBankV3Rows()
  const v4 = planBankV4(baseline, [], 'upgrade').insert
  const change = planBankV5(baseline, v4, 'upgrade')
  const complete = [...v4, ...change.insert]
  const active = complete.filter((q) => q.active)

  it('публикует полный комплект в обеих локалях с теми же ключами и порядком', () => {
    expect(QUESTION_BANK_VERSION).toBe(5)
    expect(comparableBankVersions(5)).toEqual([3, 4, 5])
    expect(change.update).toEqual([])
    expect(change.insert).toHaveLength(71)
    expect(active).toHaveLength(2280)
    expect(active).toHaveLength(TOTAL_QUESTIONS)
    expect(matchesActiveBankV5(active)).toBe(true)
    expect(matchesActiveBankV5(active.slice(0, -1))).toBe(false)
    expect(matchesActiveBankV5([...active.slice(0, -1), active[0]])).toBe(false)
    const pilot = buildDepthPilot('D1+P1+R1')
    expect(BANK_SCORING_DATA).toEqual(pilot.scoring)
    expect(BANK_V4_SCORING_DATA_V2).toEqual(buildDepthPilot('bank4').scoring)
    for (const [i, q] of change.insert.entries()) {
      const expected = pilot.questions[2209 + i]
      expect(q.id).not.toMatch(/INA|HYI|AAX|AAV|RES_PHYS|SPEC_INT|HON|RES_AFF/)
      expect(q).toMatchObject({
        active: true,
        sortOrder: expected.sortOrder,
        scenario: expected.scenario,
        scenarioEn: expected.scenarioEn,
      })
      expect(JSON.parse(q.options)).toEqual(expected.options)
    }
    const answered = new Set(v4.filter((q) => q.active).map((q) => q.id))
    expect(buildQuizBankProgress(active, { answered, skipped: new Set() })).toMatchObject({
      totalAnswered: 2209,
      availableCount: 71,
      hasOnlyUpdatedQuestions: false,
    })
  })

  it('сохраняет знаменатель в прежней инструкции, в новой берёт 20 и не открывает личные шкалы', () => {
    const totals = (bankVersion: number) =>
      makeGuideInput({
        source: 'cumulative',
        date: null,
        bankVersion,
        scoringVersion: 2,
        scores: {},
      }).bank?.totalRelevantByScale
    expect(totals(4)).toMatchObject({ INA: 9, HYI: 9, HON: 15 })
    expect(totals(5)).toMatchObject({ INA: 20, HYI: 20, HON: 20 })
    expect(totals(5)).not.toHaveProperty('RES_AFF')
    expect(totals(6)).toBeUndefined()
  })

  it('совмещает предпросмотр гостя и серверный расчёт по всем новым ключам, включая нули', () => {
    const questions = change.insert.map((q) => ({ ...q, options: JSON.parse(q.options) as QuizOptionData[] }))
    for (const selectedOption of [0, 1, 2, 3]) {
      const answers = new Map(questions.map(({ id }) => [id, selectedOption]))
      const server = computeScoresCore(questions.map((q) => ({ ...q, selectedOption })))
      expect(computeClientScores(answers, questions)).toEqual(server.normalized)
      expect(computeClientRelevantCounts(answers, questions)).toEqual(server.relevantCounts)
    }
  })

  it('даёт тот же банк с нуля, при повторе и после архивирования всех 71 вопросов', () => {
    expect(planBankV5(baseline, [], 'upgrade').insert).toEqual(complete)
    expect(planBankV5(baseline, complete, 'upgrade')).toEqual({ insert: [], update: [], activeCount: 2280 })
    const undo = planBankV5(baseline, complete, 'rollback')
    expect(undo.activeCount).toBe(2209)
    expect(undo.insert).toEqual([])
    expect(undo.update).toEqual(change.insert.map((q) => ({ ...q, active: false })))
    const archived = [...v4, ...undo.update]
    expect(planBankV5(baseline, archived, 'rollback')).toEqual({ insert: [], update: [], activeCount: 2209 })
    expect(planBankV5(baseline, archived, 'upgrade').update).toEqual(change.insert)
  })

  it('отказывает на банке 3, при неполном пакете, изменённом тексте или ключе', () => {
    for (
      const rows of [
        baseline,
        complete.slice(1),
        complete.slice(0, -1),
        [...complete.slice(0, -1), { ...complete.at(-1)!, scenarioEn: 'Other' }],
        [...complete.slice(0, -1), { ...complete.at(-1)!, active: false }],
        [{ ...complete[0], options: '[]' }, ...complete.slice(1)],
      ]
    ) {
      expect(() => planBankV5(baseline, rows, 'upgrade')).toThrow()
    }
  })
})
