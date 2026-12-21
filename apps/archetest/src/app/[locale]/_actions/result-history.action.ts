'use server'

import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma } from '@/lib/db'
import { getLocale } from 'next-intl/server'
import { z } from 'zod/v4'
import { PERSONALITY_TYPES } from '../_data/personality-types'
import { buildProfileHistory } from '../_lib/profile-history'
import type { QuizOptionData } from '../_lib/scoring-core'
import { describeQuizChanges } from '../_lib/synthesis-after'

async function readHistory(ownerId?: string) {
  const session = await getSession()
  if (!session?.user?.id || (ownerId !== undefined && ownerId !== session.user.id)) {
    return null
  }

  const db = getEnhancedPrisma(await getDbUser(session))
  const [sessions, locale] = await Promise.all([
    db.quizSession.findMany({
      where: { userId: session.user.id, completedAt: { not: null } },
      select: {
        id: true,
        questionBankVersion: true,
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
    versions: sessions.map(({ questionBankVersion }) => questionBankVersion),
    portions: sessions.map(({ id, answeredCount, completedAt }) => ({ id, answeredCount, completedAt })).reverse(),
    snapshots,
    scales: PERSONALITY_TYPES.map(({ code, label, labelEn }) => ({ code, label: locale === 'en' ? labelEn : label })),
  }
}

export async function getResultHistoryAction() {
  const history = await readHistory()
  if (!history) { return null }
  const { portions, snapshots, scales } = history
  return { portions, snapshots, scales }
}

const changeRequest = z.object({ ownerId: z.string().min(1).max(256), sessionId: z.string().min(1).max(256) })

/** Сравнение привязано к квитанции сохранения, даже если позже завершилась другая порция. */
export async function getQuizChangesAction(input: z.infer<typeof changeRequest>) {
  const parsed = changeRequest.safeParse(input)
  if (!parsed.success) { return null }
  const history = await readHistory(parsed.data.ownerId)
  if (!history) { return null }
  const end = history.snapshots.findIndex(({ id }) => id === parsed.data.sessionId)
  if (end < 1) { return null }
  return describeQuizChanges(
    history.snapshots[end - 1],
    history.snapshots[end],
    history.versions.slice(end - 1, end + 1),
  )
}
