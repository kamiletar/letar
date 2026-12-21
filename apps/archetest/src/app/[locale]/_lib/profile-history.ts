import { getBankSlot } from '../_data/bank-v4/registry'
import { ALL_SCALE_CODES, type PersonalityTypeCode } from '../_data/personality-types'
import { appendCumulativeAnswer, type CumulativeAnswer } from './cumulative-answers'
import {
  BANK_SCORING_DATA,
  computeScoresCore,
  confidenceFromCount,
  type QuizOptionData,
  type QuizScores,
  type ScoringData,
} from './scoring-core'

interface CompletedPortion {
  id: string
  completedAt: Date | null
  answers: readonly { questionId: string | null; selectedOption: number }[]
}

interface ProfileQuestion {
  id: string
  sortOrder: number
  options: QuizOptionData[]
}

type Replacement = 'answer' | 'revision' | 'incompatible'

export interface ProfileHistorySnapshot {
  id: string
  completedAt: Date
  profile: Pick<QuizScores, 'normalized' | 'relevantCounts' | 'confidence'> | null
  /** Только принятые замены этой порции. Вопросы и выбор остаются на сервере. */
  replacements?: Partial<Record<PersonalityTypeCode, Replacement>>
}

/** Все точки одного пользователя пересчитываются вместе по одному справочнику и ключу. */
export function buildProfileHistory(
  portions: readonly CompletedPortion[],
  questions: readonly ProfileQuestion[],
  data: ScoringData = BANK_SCORING_DATA,
): ProfileHistorySnapshot[] {
  const byId = new Map(questions.map((question) => [question.id, question]))
  const cumulative = new Map<string, CumulativeAnswer>()
  let profile: ProfileHistorySnapshot['profile'] = null
  return portions.flatMap(({ id, completedAt, answers }) => {
    if (!completedAt) {
      return []
    }

    let changed = false
    const replacements: NonNullable<ProfileHistorySnapshot['replacements']> = {}
    for (const { questionId, selectedOption } of answers) {
      const question = questionId ? byId.get(questionId) : undefined
      if (!question) { continue }
      const previous = cumulative.get(getBankSlot(question.id))
      if (!appendCumulativeAnswer(cumulative, question, selectedOption)) { continue }
      changed = true
      if (!previous) { continue }
      const oldKeys = data.perQuestionMax[previous.sortOrder + 1]
      const newKeys = data.perQuestionMax[question.sortOrder + 1]
      for (const code of ALL_SCALE_CODES) {
        const oldKey = oldKeys?.[code] > 0
        const newKey = newKeys?.[code] > 0
        if (oldKey !== newKey) {
          replacements[code] = 'incompatible'
        } else if (newKey && replacements[code] !== 'incompatible') {
          if (previous.id !== question.id) { replacements[code] = 'revision' }
          else { replacements[code] ??= 'answer' }
        }
      }
    }

    if (changed) {
      const { normalized, relevantCounts, confidence } = computeScoresCore([...cumulative.values()], data)
      profile = { normalized, relevantCounts, confidence }
    }
    return [{ id, completedAt, profile, replacements }]
  })
}

export function getHistoryScalePoint({ id, completedAt, profile }: ProfileHistorySnapshot, code: PersonalityTypeCode) {
  const confidence = profile?.confidence[code]
  const score = profile?.normalized[code]
  const relevantCount = profile?.relevantCounts[code]
  if (
    !confidence || !['low', 'moderate', 'high'].includes(confidence)
    || score === undefined || !Number.isFinite(score) || score < 0 || score > 100
    || relevantCount === undefined || !Number.isInteger(relevantCount) || relevantCount <= 0
    || confidenceFromCount(relevantCount) === 'insufficient'
  ) { return null }
  return { id, completedAt, score: Math.round(score * 10) / 10, relevantCount }
}

export type HistoryScalePoint = NonNullable<ReturnType<typeof getHistoryScalePoint>>

function previousDay(
  snapshots: readonly ProfileHistorySnapshot[],
  end: number,
  dayKey: (date: Date) => string,
) {
  const selected = snapshots[end]
  if (!selected) { return -1 }
  const day = dayKey(selected.completedAt)
  for (let index = end - 1; index >= 0; index--) {
    if (dayKey(snapshots[index].completedAt) !== day) { return index }
  }
  return -1
}

/** Для произвольной пары учитываем и замены между выбранными точками. */
export function getHistoryComparison(
  snapshots: readonly ProfileHistorySnapshot[],
  code: PersonalityTypeCode,
  end: number,
  dayKey: (date: Date) => string,
  base = previousDay(snapshots, end, dayKey),
) {
  const before = snapshots[base]
  const after = snapshots[end]
  const earlier = before && getHistoryScalePoint(before, code)
  const later = after && getHistoryScalePoint(after, code)
  const empty = { base, earlier, later, difference: null, replacement: null }
  if (!after || !before || dayKey(before.completedAt) === dayKey(after.completedAt)) {
    return { ...empty, reason: 'single' } as const
  }
  const changes = snapshots.slice(base + 1, end + 1).map((row) => row.replacements?.[code])
  if (
    base >= end || before.completedAt >= after.completedAt || changes.includes('incompatible')
    || (earlier && later && earlier.relevantCount > later.relevantCount)
  ) {
    return { ...empty, reason: 'incompatible' } as const
  }
  if (!earlier || !later) {
    const count = before.profile?.relevantCounts[code]
    if (
      later && count !== undefined && Number.isInteger(count) && count >= 0
      && confidenceFromCount(count) === 'insufficient'
    ) {
      return { ...empty, reason: 'covered' } as const
    }
    return { ...empty, reason: 'missing' } as const
  }
  const replacement = changes.includes('revision') ? 'revision' : changes.includes('answer') ? 'answer' : null
  return {
    base,
    earlier,
    later,
    difference: Math.round((later.score - earlier.score) * 10) / 10,
    replacement,
    reason: 'compared',
  } as const
}

export function findRecentProfileChange(
  snapshots: readonly ProfileHistorySnapshot[],
  order: readonly PersonalityTypeCode[],
  dayKey: (date: Date) => string,
) {
  const end = snapshots.length - 1
  const base = previousDay(snapshots, end, dayKey)
  if (base < 0) { return null }
  for (const code of order) {
    const change = getHistoryComparison(snapshots, code, end, dayKey, base)
    if (change.reason === 'compared' && change.later.relevantCount > change.earlier.relevantCount) {
      const { earlier, later, difference } = change
      return { code, earlier, later, difference }
    }
  }
  return null
}

export function findRecentCoverageChanges(
  snapshots: readonly ProfileHistorySnapshot[],
  order: readonly PersonalityTypeCode[],
  dayKey: (date: Date) => string,
) {
  const end = snapshots.length - 1
  const base = previousDay(snapshots, end, dayKey)
  if (base < 0) { return [] }
  return order.filter((code) => getHistoryComparison(snapshots, code, end, dayKey, base).reason === 'covered')
}
