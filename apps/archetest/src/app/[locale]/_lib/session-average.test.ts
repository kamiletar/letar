import { describe, expect, it } from 'vitest'
import { bankV4Replacements } from '../_data/bank-v4/registry'
import { BANK_V4_SCORING_DATA_V2 } from './scoring-core'
import { averageQuizPortions } from './session-average'

function portion(questionBankVersion: number, sortOrder: number, raw: Record<string, number>, isValid = true) {
  return { questionBankVersion, answers: [{ question: { sortOrder } }], scores: JSON.stringify(raw), isValid }
}

describe('среднее по сопоставимым порциям', () => {
  it('сразу сохраняет среднее двух неизменённых прохождений банка 3', () => {
    const portions = [portion(3, 4, { BOR: 3 }), portion(3, 4, { BOR: 0 })]
    expect(averageQuizPortions(portions, 4, BANK_V4_SCORING_DATA_V2)).toEqual(averageQuizPortions(portions, 3))
    expect(averageQuizPortions(portions, 4, BANK_V4_SCORING_DATA_V2)?.BOR).toBe(50)
  })

  it('использует максимумы редакции, на которую отвечали, при совместном среднем 3 и 4', () => {
    const revision = bankV4Replacements.find(({ originalNumber }) => originalNumber === 1497)!
    const portions = [portion(3, 1496, { AVD: 2, DEP: 1 }), portion(4, revision.sortOrder, { AVD: 2 })]
    expect(averageQuizPortions(portions, 4, BANK_V4_SCORING_DATA_V2)).toMatchObject({ AVD: 100, DEP: 50 })
  })

  it('требует две валидные порции с известными вопросами и исключает банки 1 и 2', () => {
    const valid = portion(3, 4, { BOR: 3 })
    const skipped = portion(4, 4, { BOR: 0 }, false)
    const empty = { ...valid, answers: [] }
    const old = [portion(1, 4, { BOR: 3 }), portion(2, 4, { BOR: 3 })]
    expect(averageQuizPortions([valid, skipped, empty, ...old], 4, BANK_V4_SCORING_DATA_V2)).toBeNull()
  })
})
