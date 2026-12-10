'use server'

import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma } from '@/lib/db'
import { getLocale } from 'next-intl/server'
import { PERSONALITY_TYPES } from '../_data/personality-types'
import { buildProfileHistory } from '../_lib/profile-history'
import type { QuizOptionData } from '../_lib/scoring-core'

export async function getResultHistoryAction() {
  const session = await getSession()
  if (!session?.user?.id) {
    return null
  }

  const db = getEnhancedPrisma(await getDbUser(session))
  const [sessions, locale] = await Promise.all([
    db.quizSession.findMany({
      where: { userId: session.user.id, completedAt: { not: null } },
      select: {
        id: true,
        answeredCount: true,
        completedAt: true,
        answers: {
          select: { questionId: true, selectedOption: true },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
      orderBy: [{ completedAt: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
    }),
    getLocale(),
  ])

  const questionIds = new Set<string>()
  for (const { answers } of sessions) {
    for (const { questionId } of answers) {
      if (questionId) {
        questionIds.add(questionId)
      }
    }
  }

  const questions = questionIds.size > 0
    ? await db.quizQuestion.findMany({
      where: { id: { in: [...questionIds] } },
      select: { id: true, sortOrder: true, options: true },
    })
    : []

  const snapshots = buildProfileHistory(
    sessions,
    questions.map(({ id, sortOrder, options }) => ({
      id,
      sortOrder,
      options: JSON.parse(options) as QuizOptionData[],
    })),
  )
  return {
    portions: sessions.map(({ id, answeredCount, completedAt }) => ({ id, answeredCount, completedAt })).reverse(),
    snapshots,
    scales: PERSONALITY_TYPES.map(({ code, label, labelEn }) => ({ code, label: locale === 'en' ? labelEn : label })),
  }
}
