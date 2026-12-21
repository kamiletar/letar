import 'server-only'
import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma } from '@/lib/db'
import { unstable_rethrow } from 'next/navigation'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { getLeadingCharacterTraits } from './profile-sections'
import { readQuizBankProgress } from './quiz-bank-progress'
import { getScoringNotice } from './scoring-notice'
import { readCumulativeProfile } from './server-scoring'

type Counters = Awaited<ReturnType<typeof readQuizBankProgress>>

export type HomeProgress = {
  userId: string | null
  progress: Counters | null
  unavailable: boolean
  owner?: {
    name: string | null
    latest: { date: string; answered: number } | null
    trait: { code: PersonalityTypeCode; answered: number } | null
    scoringNotice: PersonalityTypeCode[]
  }
}

export async function readHomeProgress(): Promise<HomeProgress> {
  let userId: string | null = null
  try {
    const session = await getSession()
    if (!session?.user.id) { return { userId: null, progress: null, unavailable: false } }
    userId = session.user.id
    const name = session.user.name?.trim() || null
    const db = getEnhancedPrisma(await getDbUser(session))
    const {
      totalAnswered,
      totalSkipped,
      totalQuestions,
      coveragePercent,
      availableCount,
      hasOnlyUpdatedQuestions,
      sessionsCount,
    } = await readQuizBankProgress(db, userId)
    const hasSavedWork = totalAnswered > 0 || sessionsCount > 0
    const [profile, latest, scoringNotice] = hasSavedWork
      ? await Promise.all([
        readCumulativeProfile(db, userId),
        db.quizSession.findFirst({
          where: { userId, completedAt: { not: null } },
          orderBy: [{ completedAt: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
          select: { completedAt: true, answeredCount: true },
        }),
        getScoringNotice(db, userId),
      ])
      : [null, null, []]
    const scores = profile?.scores
    const leader = scores
      && getLeadingCharacterTraits(scores.normalized, scores.relevantCounts, scores.confidence).leaders[0]
    return {
      userId,
      progress: {
        totalAnswered,
        totalSkipped,
        totalQuestions,
        coveragePercent,
        availableCount,
        hasOnlyUpdatedQuestions,
        sessionsCount,
      },
      unavailable: false,
      owner: {
        name,
        latest: latest?.completedAt ? { date: latest.completedAt.toISOString(), answered: latest.answeredCount } : null,
        trait: leader && scores ? { code: leader.code, answered: scores.relevantCounts[leader.code] } : null,
        scoringNotice,
      },
    }
  } catch (error) {
    unstable_rethrow(error)
    return { userId, progress: null, unavailable: true }
  }
}
