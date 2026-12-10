import { describe, expect, it } from 'vitest'
import { buildProfileHistory } from './profile-history'
import { BANK_SCORING_DATA } from './scoring-core'

describe('buildProfileHistory', () => {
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
