import type { getEnhancedPrisma } from '@/lib/db'
import { ALL_SCALE_CODES, type PersonalityTypeCode } from '../_data/personality-types'
import { getProfileScale } from './profile-sections'
import { BANK_SCORING_DATA_V1, BANK_V4_SCORING_DATA_V2, type QuizScores, SCORING_VERSION } from './scoring-core'
import { readProfileInputs, scoreCumulativeAnswers } from './server-scoring'

type NoticeDb = ReturnType<typeof getEnhancedPrisma>

export function changedProfileScales(before: QuizScores | null, after: QuizScores | null): PersonalityTypeCode[] {
  if (!before || !after) { return [] }
  return ALL_SCALE_CODES.filter((code) => {
    const previous = getProfileScale(code, before.normalized, before.relevantCounts, before.confidence)
    const current = getProfileScale(code, after.normalized, after.relevantCounts, after.confidence)
    return previous.score !== current.score
      || previous.confidence !== current.confidence
      || before.levels[code] !== after.levels[code]
  })
}

export async function getScoringNotice(db: NoticeDb, userId: string, version: number = SCORING_VERSION) {
  if (version !== 2) { return [] }
  const user = await db.user.findUnique({ where: { id: userId }, select: { scoringNoticeVersion: true } })
  if (!user || user.scoringNoticeVersion >= version) { return [] }
  // Берём один набор сохранённых ответов до банка 4 и сравниваем только методику.
  const { answers, questions } = await readProfileInputs(db, userId, 4)
  return changedProfileScales(
    scoreCumulativeAnswers(answers, questions, BANK_SCORING_DATA_V1).scores,
    scoreCumulativeAnswers(answers, questions, BANK_V4_SCORING_DATA_V2).scores,
  )
}
