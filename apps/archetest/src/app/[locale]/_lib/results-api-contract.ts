import { ALL_SCALE_CODES } from '../_data/personality-types'
import { QUESTION_BANK_VERSION } from '../_data/question-bank-version'
import { getProfileScale } from './profile-sections'
import { getScaleBankCoverage, type QuizScores, SCORING_VERSION } from './scoring-core'

export function createResultsResponse(scores: QuizScores | null, calculatedAt: Date) {
  const answered = scores?.answersWithSortOrder.map(({ sortOrder }) => sortOrder) ?? []
  return {
    schemaVersion: 1,
    calculatedAt: calculatedAt.toISOString(),
    bankVersion: QUESTION_BANK_VERSION,
    scoringVersion: SCORING_VERSION,
    scales: ALL_SCALE_CODES.map((code) => {
      const scale = getProfileScale(code, scores?.normalized ?? {}, scores?.relevantCounts, scores?.confidence)
      return {
        code,
        percent: scale.score,
        relevantAnswers: scale.answered ?? 0,
        coverage: getScaleBankCoverage(code, answered),
        confidence: scale.confidence,
      }
    }),
  }
}
