import { describe, expect, it } from 'vitest'
import bankV3 from '../../../../prisma/questions-dump.json'
import { bankV4Replacements } from '../_data/bank-v4/registry'
import { appendCumulativeAnswer, type CumulativeAnswer } from './cumulative-answers'
import { BANK_V4_SCORING_DATA_V2, computeScoresCore, getScaleBankCoverage, type QuizOptionData } from './scoring-core'

describe('накопленный профиль по редакциям', () => {
  it('сохраняет ключ оригинала до ответа на замену и игнорирует запоздалый оригинал', () => {
    const revision = bankV4Replacements.find(({ originalNumber }) => originalNumber === 1497)!
    const stored = bankV3.find(({ id }) => id === revision.originalId)!
    const original = { ...stored, options: JSON.parse(stored.options) as QuizOptionData[] }
    const replacement = { id: revision.newId, sortOrder: revision.sortOrder, options: revision.options }
    const slots = new Map<string, CumulativeAnswer>()
    const scores = () => computeScoresCore([...slots.values()], BANK_V4_SCORING_DATA_V2)
    expect(appendCumulativeAnswer(slots, original, 1)).toBe(true)
    expect(scores().raw).toMatchObject({ AVD: 2, DEP: 1, BAR: 1, PAG: 2, DPR: 2 })
    expect(appendCumulativeAnswer(slots, replacement, 3)).toBe(true)
    expect(appendCumulativeAnswer(slots, replacement, 1)).toBe(true)
    expect(appendCumulativeAnswer(slots, original, 0)).toBe(false)
    expect(slots.size).toBe(1)
    expect(scores().raw).toMatchObject({ AVD: 2, DEP: 0, BAR: 0, PAG: 0, DPR: 0 })
    expect(scores().relevantCounts).toMatchObject({ AVD: 1, DEP: 0 })
    expect(scores().levels.DEP).toBe('insufficient_data')
    expect(getScaleBankCoverage('AVD', [revision.sortOrder], BANK_V4_SCORING_DATA_V2))
      .toBe(1 / BANK_V4_SCORING_DATA_V2.totalRelevantByScale.AVD)
  })
})
