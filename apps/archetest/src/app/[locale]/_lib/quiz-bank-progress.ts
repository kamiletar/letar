import type { getEnhancedPrisma } from '@/lib/db'
import { getBankSlot } from '../_data/bank-v4/registry'
import { isValidityQuestion } from '../_data/validity-checks'

interface BankCandidate {
  id: string
  sortOrder: number
}

interface BankActivity {
  answered: Set<string>
  skipped: Set<string>
}

type BankDb = ReturnType<typeof getEnhancedPrisma>

export async function readQuizBankActivity(db: BankDb, userId: string) {
  const where = { session: { userId } }
  const [answers, skips] = await Promise.all([
    db.quizAnswer.findMany({ where, select: { questionId: true }, distinct: ['questionId'] }),
    db.quizSkippedQuestion.findMany({ where, select: { questionId: true }, distinct: ['questionId'] }),
  ])
  return {
    answered: new Set(answers.flatMap(({ questionId }) => questionId ? [questionId] : [])),
    skipped: new Set(skips.map(({ questionId }) => questionId)),
    historyComplete: answers.every(({ questionId }) => Boolean(questionId)),
  }
}

export function groupQuizCandidates<T extends BankCandidate>(
  active: readonly T[],
  { answered, skipped }: BankActivity,
) {
  const answeredSlots = new Set([...answered].map(getBankSlot))
  const fresh: T[] = []
  const updated: T[] = []
  for (const question of active) {
    if (isValidityQuestion(question.sortOrder) || answered.has(question.id) || skipped.has(question.id)) {
      continue
    }
    if (answeredSlots.has(getBankSlot(question.id))) {
      updated.push(question)
    } else {
      fresh.push(question)
    }
  }
  return { fresh, updated }
}

export function buildQuizBankProgress(active: readonly BankCandidate[], activity: BankActivity) {
  const slots = new Set(active.map(({ id }) => getBankSlot(id)))
  const answered = new Set([...activity.answered].map(getBankSlot).filter((slot) => slots.has(slot)))
  const skipped = new Set(
    [...activity.skipped].map(getBankSlot).filter((slot) => slots.has(slot) && !answered.has(slot)),
  )
  const { fresh, updated } = groupQuizCandidates(active, activity)
  return {
    totalAnswered: answered.size,
    totalSkipped: skipped.size,
    totalQuestions: slots.size,
    coveragePercent: slots.size > 0 ? Math.round((answered.size / slots.size) * 1000) / 10 : 0,
    availableCount: fresh.length + updated.length,
    hasOnlyUpdatedQuestions: fresh.length === 0 && updated.length > 0,
  }
}

export async function readQuizBankProgress(db: BankDb, userId: string) {
  const [active, activity, sessionsCount] = await Promise.all([
    db.quizQuestion.findMany({ where: { active: true }, select: { id: true, sortOrder: true } }),
    readQuizBankActivity(db, userId),
    db.quizSession.count({ where: { userId, completedAt: { not: null } } }),
  ])
  return { ...buildQuizBankProgress(active, activity), sessionsCount }
}
