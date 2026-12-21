'use server'

import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma } from '@/lib/db'
import { setImmediate } from 'node:timers/promises'
import { z } from 'zod/v4'
import { matchesActiveBankV4 } from '../_data/bank-v4/registry'
import { QUESTION_BANK_VERSION } from '../_data/question-bank-version'
import { coverageRuns, type StartedPortion } from '../_lib/guide-forecast'
import { GUIDE_TOPICS } from '../_lib/guide-topics'
import { readQuizBankActivity } from '../_lib/quiz-bank-progress'

const ids = z.array(z.string().min(1).max(128)).max(50)
const draft = z.object({ ids: ids.min(1), skipped: ids }).refine((d) =>
  new Set(d.ids).size === d.ids.length && d.skipped.every((id) => d.ids.includes(id))
)

/** Только владельцу. От черновика нужны идентификаторы, без ответов, настроения и текста. */
export async function getGuideForecast(viewer: string, started?: StartedPortion) {
  const session = await getSession()
  if (!session?.user?.id || session.user.id !== viewer || QUESTION_BANK_VERSION !== 4) { return null }
  const parsed = draft.optional().safeParse(started)
  if (!parsed.success) { return null }
  const db = getEnhancedPrisma(await getDbUser(session))
  const [bank, activity] = await Promise.all([
    db.quizQuestion.findMany({ where: { active: true }, select: { id: true, sortOrder: true } }),
    readQuizBankActivity(db, session.user.id),
  ])
  if (activity.historyComplete === false || !matchesActiveBankV4(bank)) { return null }
  const runs = coverageRuns(bank, activity, parsed.data, GUIDE_TOPICS)
  let step = runs.next()
  while (!step.done) {
    await setImmediate()
    step = runs.next()
  }
  return step.value
}
