import { describe, expect, it, vi } from 'vitest'
import { bankV3Cases } from '../_data/bank-v4/scoring-baseline.fixture'
import { BANK_SCORING_DATA_V1, BANK_V4_SCORING_DATA_V2, computeScoresCore } from './scoring-core'
import { changedProfileScales, getScoringNotice } from './scoring-notice'

describe('уведомление об уточнении расчёта', () => {
  it('выделяет только изменившуюся шкалу у прежней порции и отличает исчезнувшее измерение', () => {
    for (const answers of [bankV3Cases.borComparison, bankV3Cases.missingScale]) {
      expect(changedProfileScales(
        computeScoresCore(answers, BANK_SCORING_DATA_V1),
        computeScoresCore(answers, BANK_V4_SCORING_DATA_V2),
      )).toEqual(['BOR'])
    }
    const unchanged = bankV3Cases.measuredZero
    expect(changedProfileScales(
      computeScoresCore(unchanged, BANK_SCORING_DATA_V1),
      computeScoresCore(unchanged, BANK_V4_SCORING_DATA_V2),
    )).toEqual([])
    expect(changedProfileScales(null, null)).toEqual([])
  })

  it('учитывает подтверждение только нужного аккаунта и читает исходные ответы один раз', async () => {
    const findUnique = vi.fn(async ({ where }: { where: { id: string } }) => ({
      scoringNoticeVersion: where.id === 'seen' ? 2 : 0,
    }))
    const findMany = vi.fn(async () =>
      bankV3Cases.missingScale.map(({ selectedOption, sortOrder, options }) => ({
        selectedOption,
        questionId: 'fixture',
        question: { id: 'fixture', sortOrder, options: JSON.stringify(options) },
      }))
    )
    const db = { user: { findUnique }, quizAnswer: { findMany } } as never
    await expect(getScoringNotice(db, 'seen', 2)).resolves.toEqual([])
    expect(findMany).not.toHaveBeenCalled()
    await expect(getScoringNotice(db, 'affected', 2)).resolves.toEqual(['BOR'])
    expect(findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      where: { session: { userId: 'affected', questionBankVersion: { lt: 4 } } },
    }))
  })
})
