import type { PersonalityTypeCode } from '../_data/personality-types'
import { appendCumulativeAnswer, type CumulativeAnswer } from './cumulative-answers'
import { canInterpretProfileScale, getProfileScale } from './profile-sections'
import { computeScoresCore, type QuizOptionData, type QuizScores, type ScoringData } from './scoring-core'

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

export function buildProfileHistory(
  portions: readonly CompletedPortion[],
  questions: readonly ProfileQuestion[],
  data?: ScoringData,
) {
  const byId = new Map(questions.map((question) => [question.id, question]))
  const cumulative = new Map<string, CumulativeAnswer>()
  let profile: Pick<QuizScores, 'normalized' | 'relevantCounts' | 'confidence'> | null = null
  return portions.flatMap(({ id, completedAt, answers }) => {
    if (!completedAt) {
      return []
    }

    let changed = false
    for (const { questionId, selectedOption } of answers) {
      const question = questionId ? byId.get(questionId) : undefined
      if (question && appendCumulativeAnswer(cumulative, question, selectedOption)) {
        changed = true
      }
    }

    if (changed) {
      const { normalized, relevantCounts, confidence } = computeScoresCore([...cumulative.values()], data)
      profile = { normalized, relevantCounts, confidence }
    }
    return [{ id, completedAt, profile }]
  })
}

export type ProfileHistorySnapshot = ReturnType<typeof buildProfileHistory>[number]

export function getHistoryScalePoint({ id, completedAt, profile }: ProfileHistorySnapshot, code: PersonalityTypeCode) {
  const confidence = profile?.confidence[code]
  const score = profile?.normalized[code]
  const relevantCount = profile?.relevantCounts[code]
  if (
    !confidence || confidence === 'insufficient'
    || score === undefined || !Number.isFinite(score) || score < 0 || score > 100
    || relevantCount === undefined || !Number.isInteger(relevantCount) || relevantCount <= 0
  ) { return null }
  return { id, completedAt, score, relevantCount }
}

export type HistoryScalePoint = NonNullable<ReturnType<typeof getHistoryScalePoint>>

function getRecentProfilePair(
  snapshots: readonly ProfileHistorySnapshot[],
  dayKey: (date: Date) => string,
) {
  const [before, after] = snapshots.filter(({ profile }) => profile !== null).slice(-2)
  if (!before || !after || dayKey(before.completedAt) === dayKey(after.completedAt)) { return null }
  return { before, after }
}

export function findRecentProfileChange(
  snapshots: readonly ProfileHistorySnapshot[],
  order: readonly PersonalityTypeCode[],
  dayKey: (date: Date) => string,
) {
  const pair = getRecentProfilePair(snapshots, dayKey)
  if (!pair) { return null }
  const { before, after } = pair

  for (const code of order) {
    const earlier = getHistoryScalePoint(before, code)
    const later = getHistoryScalePoint(after, code)
    if (earlier && later && later.relevantCount > earlier.relevantCount) {
      return { code, earlier, later, difference: later.score - earlier.score }
    }
  }
  return null
}

export function findRecentCoverageChanges(
  snapshots: readonly ProfileHistorySnapshot[],
  order: readonly PersonalityTypeCode[],
  dayKey: (date: Date) => string,
) {
  const pair = getRecentProfilePair(snapshots, dayKey)
  const previous = pair?.before.profile
  const current = pair?.after.profile
  if (!previous || !current) { return [] }
  return order.filter((code) => {
    const earlier = getProfileScale(code, previous.normalized, previous.relevantCounts, previous.confidence)
    const later = getProfileScale(code, current.normalized, current.relevantCounts, current.confidence)
    return earlier.answered !== null && later.answered !== null && later.answered > earlier.answered
      && !canInterpretProfileScale(earlier) && canInterpretProfileScale(later)
  })
}
