// @vitest-environment node
import { SCORED_SCALE_CODES } from '@/app/[locale]/_data/personality-types'
import { QUESTION_BANK_VERSION } from '@/app/[locale]/_data/question-bank-version'
import { selectQuizPortion } from '@/app/[locale]/_lib/quiz-selection'
import { BANK_SCORING_DATA, computeScoresCore, countRelevantAnswered } from '@/app/[locale]/_lib/scoring-core'
import { getDominantScale } from '@/app/[locale]/_lib/stratified-shuffle'
import { describe, expect, it } from 'vitest'
import { buildDepthPilot, depthCodes, keyOverlap } from '../../scripts/bank-depth'

describe('AT-271 · отдельная редакция для интервью', () => {
  const baseline = buildDepthPilot('bank4')
  const draft = buildDepthPilot('D1')
  const combined = buildDepthPilot('D1+P1')
  const additions = combined.questions.slice(baseline.questions.length)
  const reserve = buildDepthPilot('D1+P1+R1')
  const allAdditions = reserve.questions.slice(baseline.questions.length)
  const newOrders = allAdditions.map((q) => q.sortOrder)

  it('не теряет архивные позиции, не включает P1 дважды и воспроизводит банк 5', () => {
    expect(QUESTION_BANK_VERSION).toBe(5)
    expect(baseline.questions).toHaveLength(2209)
    expect(draft.questions).toHaveLength(2264)
    expect(additions).toHaveLength(61)
    expect(allAdditions.every((q) => !q.active)).toBe(true)
    expect(reserve.questions.slice(0, combined.questions.length)).toEqual(combined.questions)
    expect(combined.questions.slice(0, draft.questions.length)).toEqual(draft.questions)
    expect(combined.questions.slice(-6).map((q) => q.id)).toEqual([
      'P1-INA-10',
      'P1-INA-11',
      'P1-INA-12',
      'P1-HYI-10',
      'P1-HYI-11',
      'P1-HYI-12',
    ])
    for (const field of ['id', 'sortOrder'] as const) {
      expect(new Set(reserve.questions.map((q) => q[field])).size).toBe(reserve.questions.length)
    }
    for (const order of newOrders) {
      expect(baseline.scoring.perQuestionMax[order + 1]).toBeUndefined()
      expect(getDominantScale(order)).toEqual(reserve.index(order).dominant)
    }
    expect(BANK_SCORING_DATA.totalRelevantByScale).toEqual(reserve.scoring.totalRelevantByScale)
    expect(baseline.scoring.totalRelevantByScale).toMatchObject({
      INA: 9,
      HYI: 9,
      AAX: 10,
      AAV: 10,
      RES_PHYS: 10,
      SPEC_INT: 11,
    })
  })

  it('даёт самостоятельный вопрос RU/EN, пояснение о пропуске и четыре частоты одной шкалы', () => {
    for (const key of ['scenario', 'scenarioEn'] as const) {
      const stems = new Set(baseline.questions.map((q) => q[key].split('\n\n')[0].toLowerCase()))
      for (const q of allAdditions) {
        const parts = q[key].split('\n\n')
        expect(parts, q.id).toHaveLength(2)
        const [stem, note] = parts
        expect(stem, q.id).toMatch(key === 'scenario' ? /^Как часто,? .+\?$/ : /^How often,? .+\?$/)
        expect(stem.match(/[\p{L}\d]+/gu)!.length, q.id).toBeLessThan(35)
        expect(stems.has(stem.toLowerCase()), q.id).toBe(false)
        stems.add(stem.toLowerCase())
        expect(note, q.id).toMatch(key === 'scenario' ? /шесть месяцев.*пропустите/ : /six months.*skip/)
      }
    }
    for (const q of allAdditions) {
      const code = q.id.split('-')[1]
      expect([...depthCodes, 'RES_AFF', 'HON']).toContain(code)
      const weights = [{}, { [code]: 1 }, { [code]: 2 }, { [code]: 3 }]
      expect(q.options.map((o) => o.scoring)).toEqual(code === 'HON' ? weights.reverse() : weights)
      for (const key of ['text', 'textEn'] as const) {
        expect(new Set(q.options.map((o) => o[key].trim()).filter(Boolean)).size).toBe(4)
      }
    }
  })

  it('считает показ, пропуск и нулевой ответ раздельно, сохраняет результаты прежних ответов', () => {
    const old = baseline.questions.map((q, i) => ({ ...q, selectedOption: i % 4 }))
    for (const bank of [draft, combined, reserve]) {
      expect(computeScoresCore(old, bank.scoring)).toEqual(computeScoresCore(old))
    }
    // Ответы ниже и на границе показывают цену пропуска даже при одинаковом нулевом балле.
    const ina = reserve.questions.filter((q) => reserve.scoring.perQuestionMax[q.sortOrder + 1]?.INA).map((q) => ({
      ...q,
      selectedOption: 0,
    }))
    expect(computeScoresCore(ina.slice(0, 14), reserve.scoring).confidence.INA).toBe('low')
    expect(computeScoresCore(ina.slice(0, 15), reserve.scoring).confidence.INA).toBe('moderate')
    const zero = computeScoresCore([{ ...additions[0], selectedOption: 0 }], combined.scoring)
    expect(zero.relevantCounts.INA).toBe(1)
    expect(zero.normalized.INA).toBe(0)
    expect(computeScoresCore([], combined.scoring).relevantCounts.INA).toBe(0)
    const max = computeScoresCore(additions.map((q) => ({ ...q, selectedOption: 3 })), combined.scoring)
    for (const code of SCORED_SCALE_CODES) {
      const target = depthCodes.some((c) => c === code)
      const count = baseline.scoring.totalRelevantByScale[code]
      expect(combined.scoring.totalRelevantByScale[code]).toBe(target ? 20 : count)
      expect(draft.scoring.totalRelevantByScale[code]).toBe(['INA', 'HYI'].includes(code) ? 17 : target ? 20 : count)
      expect(max.relevantCounts[code]).toBe(target ? 20 - count : 0)
      expect(max.normalized[code]).toBe(target ? 100 : 0)
    }
  })

  it('использует тот же подбор, но изолирует индексы сценариев', () => {
    const fresh = baseline.questions.slice(0, 300)
    const previous = countRelevantAnswered([])
    const pick = () => selectQuizPortion({ fresh, updated: [] }, 48, () => 0.41, previous)
    expect(selectQuizPortion({ fresh, updated: [] }, 48, () => 0.41, previous, baseline.index)).toEqual(pick())
    const selected = selectQuizPortion({ fresh: additions, updated: [] }, 48, () => 0.41, previous, combined.index)
    expect(new Set(selected.map((q) => q.id)).size).toBe(48)
    expect(new Set(selected.map((q) => combined.index(q.sortOrder).dominant))).toEqual(new Set(depthCodes))
    expect(newOrders.every((order) => baseline.index(order).dominant === null)).toBe(true)
    expect(newOrders.every((order) => getDominantScale(order) !== null)).toBe(true)
  })

  it('проверяет отдельный резерв и обратный ключ HON без повторной инверсии', () => {
    expect(reserve.questions).toHaveLength(combined.questions.length + 10)
    const extra = reserve.questions.slice(combined.questions.length)
    expect(reserve.scoring.totalRelevantByScale).toEqual({
      ...combined.scoring.totalRelevantByScale,
      RES_AFF: 20,
      HON: 20,
    })
    const score = (selectedOption: number) =>
      computeScoresCore(extra.map((q) => ({ ...q, selectedOption })), reserve.scoring)
    expect(score(0).normalized).toMatchObject({ RES_AFF: 0, HON: 100 })
    expect(score(3).normalized).toMatchObject({ RES_AFF: 100, HON: 0 })
    expect(score(3).relevantCounts).toMatchObject({ RES_AFF: 5, HON: 5 })
    expect(keyOverlap(extra).HON.shared).toBe(0)
    expect(keyOverlap(extra).RES_AFF.shared).toBe(0)
  })

  it('отличает пересечение шкал в одном ответе от альтернативных ответов на общий вопрос', () => {
    const overlap = keyOverlap(baseline.questions)
    expect(overlap.PAG).toMatchObject({ positive: 308, shared: 306 })
    expect(overlap.DIR).toMatchObject({ positive: 62, shared: 51 })
    expect(overlap.BAR).toMatchObject({ positive: 736, shared: 729 })
    expect(overlap.DPR).toMatchObject({ positive: 427, shared: 427 })
    expect(overlap.MAS).toMatchObject({ positive: 50, shared: 27 })
    expect(overlap.RES_PHYS).toMatchObject({ positive: 20, shared: 0, commonQuestions: 6 })
    expect(overlap.SPEC_INT).toMatchObject({ positive: 21, shared: 0, commonQuestions: 1 })
  })
})
