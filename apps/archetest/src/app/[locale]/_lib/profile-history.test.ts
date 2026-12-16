import { describe, expect, it } from 'vitest'
import { bankV4Replacements } from '../_data/bank-v4/registry'
import { appendCumulativeAnswer, type CumulativeAnswer } from './cumulative-answers'
import { buildProfileHistory, findRecentProfileChange, getHistoryScalePoint } from './profile-history'
import { BANK_SCORING_DATA, BANK_V4_SCORING_DATA_V2, computeScoresCore, type QuizOptionData } from './scoring-core'

describe('buildProfileHistory', () => {
  it('пересчитывает три даты, сохраняя старую точку и победу новой редакции над запоздалым ответом', () => {
    const revision = bankV4Replacements.find(({ originalNumber }) => originalNumber === 1497)!
    const oldOptions: QuizOptionData[] = [
      { text: '', textEn: '', scoring: {} },
      { text: '', textEn: '', scoring: { AVD: 2, DEP: 1 } },
    ]
    const original = { id: revision.originalId, sortOrder: 1496, options: oldOptions }
    const updated = { id: revision.newId, sortOrder: revision.sortOrder, options: revision.options }
    const common = [1, 2, 3, 4].map((sortOrder) => ({
      id: `fixture-${sortOrder}`,
      sortOrder,
      options: oldOptions,
    }))
    const questions = [original, updated, ...common]
    const portions = [
      [
        { questionId: original.id, selectedOption: 1 },
        ...common.map(({ id }) => ({ questionId: id, selectedOption: 0 })),
      ],
      [{ questionId: updated.id, selectedOption: 3 }],
      [{ questionId: original.id, selectedOption: 1 }],
    ].map((answers, index) => ({ id: String(index + 1), completedAt: new Date(2026, 11, index + 1), answers }))
    const data = {
      ...BANK_V4_SCORING_DATA_V2,
      perQuestionMax: {
        ...BANK_V4_SCORING_DATA_V2.perQuestionMax,
        ...Object.fromEntries(common.map(({ sortOrder }) => [sortOrder + 1, { AVD: 2 }])),
      },
    }
    const snapshots = buildProfileHistory(portions, questions, data)
    expect(snapshots).toHaveLength(3)
    expect(snapshots[0]).toEqual(buildProfileHistory(portions.slice(0, 1), questions, data)[0])
    expect(snapshots.map((point) => getHistoryScalePoint(point, 'AVD')?.score)).toEqual([20, 0, 0])
    expect(snapshots.map((point) => getHistoryScalePoint(point, 'DEP'))).toEqual([null, null, null])
    const cumulative = new Map<string, CumulativeAnswer>()
    for (const { answers } of portions) {
      for (const { questionId, selectedOption } of answers) {
        appendCumulativeAnswer(cumulative, questions.find(({ id }) => id === questionId)!, selectedOption)
      }
    }
    const { normalized, relevantCounts, confidence } = computeScoresCore([...cumulative.values()], data)
    expect(snapshots[2].profile).toEqual({ normalized, relevantCounts, confidence })
  })

  it('пересчитывает накопительный профиль с учётом поздних ответов и сохраняет все даты', () => {
    const [num, max] = Object.entries(BANK_SCORING_DATA.perQuestionMax).find(([, weights]) => weights.PAR > 0)!
    const questions = [{
      id: 'current',
      sortOrder: Number(num) - 1,
      options: [
        { text: '', textEn: '', scoring: {} },
        { text: '', textEn: '', scoring: max },
      ],
    }]
    const portions = [
      [{ questionId: null, selectedOption: 0 }],
      [{ questionId: 'current', selectedOption: 0 }],
      [{ questionId: 'current', selectedOption: 1 }],
      [{ questionId: 'deleted', selectedOption: 0 }],
    ].map((answers, index) => ({ id: String(index), completedAt: new Date(2026, 9, index + 1), answers }))

    const snapshots = buildProfileHistory(portions, questions)

    expect(snapshots.map(({ id, profile }) => [id, profile?.normalized.PAR ?? null])).toEqual([
      ['0', null],
      ['1', 0],
      ['2', 100],
      ['3', 100],
    ])
    expect(snapshots.map(({ profile }) => profile?.relevantCounts.PAR ?? 0)).toEqual([0, 1, 1, 1])
  })
})

describe('недавние изменения профиля', () => {
  type Snapshot = ReturnType<typeof buildProfileHistory>[number]
  function snapshot(id: string, date: string, score: number, relevantCount: number, sufficient = true): Snapshot {
    return {
      id,
      completedAt: new Date(date),
      profile: {
        normalized: { PAR: score },
        relevantCounts: { PAR: relevantCount },
        confidence: { PAR: sufficient ? 'moderate' : 'insufficient' },
      } as Snapshot['profile'],
    }
  }
  const day = (date: Date) => date.toISOString().slice(0, 10)
  const before = snapshot('1', '2026-12-10T18:00:00Z', 40, 8)
  const after = snapshot('2', '2026-12-12T19:00:00Z', 47, 14)

  it('показывает оба балла и объёма ответов для первой пригодной шкалы', () => {
    expect(findRecentProfileChange([before, after], ['SZD', 'PAR'], day)).toEqual({
      code: 'PAR',
      earlier: { id: '1', completedAt: before.completedAt, score: 40, relevantCount: 8 },
      later: { id: '2', completedAt: after.completedAt, score: 47, relevantCount: 14 },
      difference: 7,
    })
  })

  it('не показывает изменение для одной точки, одной даты, старых ответов или низкого покрытия', () => {
    expect(findRecentProfileChange([before], ['PAR'], day)).toBeNull()
    expect(findRecentProfileChange([before, snapshot('2', '2026-12-10T19:00:00Z', 47, 14)], ['PAR'], day)).toBeNull()
    expect(findRecentProfileChange([before, snapshot('2', '2026-12-12T19:00:00Z', 47, 8)], ['PAR'], day)).toBeNull()
    expect(findRecentProfileChange([before, snapshot('2', '2026-12-12T19:00:00Z', 47, 14, false)], ['PAR'], day))
      .toBeNull()
  })
})
