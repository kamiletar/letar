import 'server-only'
import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma } from '@/lib/db'
import { unstable_rethrow } from 'next/navigation'
import { readQuizBankProgress } from './quiz-bank-progress'

type Counters = Awaited<ReturnType<typeof readQuizBankProgress>>

export type HomeProgress = { userId: string | null; progress: Counters | null; unavailable: boolean }

export async function readHomeProgress(): Promise<HomeProgress> {
  let userId: string | null = null
  try {
    const session = await getSession()
    if (!session?.user.id) { return { userId: null, progress: null, unavailable: false } }
    userId = session.user.id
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
    }
  } catch (error) {
    unstable_rethrow(error)
    return { userId, progress: null, unavailable: true }
  }
}
