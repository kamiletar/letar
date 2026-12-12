import type { PersonalityTypeCode } from '../_data/personality-types'
import { type AnsweredQuestionInput, computeScoresCore, type QuizOptionData, type QuizScores } from './scoring-core'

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

export function buildProfileHistory(portions: readonly CompletedPortion[], questions: readonly ProfileQuestion[]) {
  const byId = new Map(questions.map((question) => [question.id, question]))
  const cumulative = new Map<string, AnsweredQuestionInput>()
  let profile: Pick<QuizScores, 'normalized' | 'relevantCounts' | 'confidence'> | null = null
  return portions.flatMap(({ id, completedAt, answers }) => {
    if (!completedAt) {
      return []
    }

    let changed = false
    for (const { questionId, selectedOption } of answers) {
      const question = questionId ? byId.get(questionId) : undefined
      if (
        !question || !question.options[selectedOption] || cumulative.get(question.id)?.selectedOption === selectedOption
      ) {
        continue
      }

      cumulative.set(question.id, { sortOrder: question.sortOrder, options: question.options, selectedOption })
      changed = true
    }

    if (changed) {
      const { normalized, relevantCounts, confidence } = computeScoresCore([...cumulative.values()])
      profile = { normalized, relevantCounts, confidence }
    }
    return [{ id, completedAt, profile }]
  })
}

type Snapshot = ReturnType<typeof buildProfileHistory>[number]

export function getHistoryScalePoint({ id, completedAt, profile }: Snapshot, code: PersonalityTypeCode) {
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

export function findRecentProfileChange(
  snapshots: readonly Snapshot[],
  order: readonly PersonalityTypeCode[],
  dayKey: (date: Date) => string,
) {
  const [before, after] = snapshots.filter(({ profile }) => profile !== null).slice(-2)
  if (!before || !after || dayKey(before.completedAt) === dayKey(after.completedAt)) { return null }

  for (const code of order) {
    const earlier = getHistoryScalePoint(before, code)
    const later = getHistoryScalePoint(after, code)
    if (earlier && later && later.relevantCount > earlier.relevantCount) {
      return { code, earlier, later, difference: later.score - earlier.score }
    }
  }
  return null
}
