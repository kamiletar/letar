import { describe, expect, it } from 'vitest'
import { buildProfileHistory, findRecentProfileChange } from './profile-history'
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
