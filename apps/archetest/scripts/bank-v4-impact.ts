import type { ZenStackClient } from '@zenstackhq/orm'
import { createHash } from 'node:crypto'
import { ALL_SCALE_CODES } from '../src/app/[locale]/_data/personality-types'
import { buildProfileHistory } from '../src/app/[locale]/_lib/profile-history'
import {
  BANK_SCORING_DATA_V1,
  BANK_V4_SCORING_DATA_V2,
  type QuizOptionData,
} from '../src/app/[locale]/_lib/scoring-core'
import { changedProfileScales } from '../src/app/[locale]/_lib/scoring-notice'
import { scoreCumulativeAnswers } from '../src/app/[locale]/_lib/server-scoring'
import type { schema } from '../src/generated/schema'
import { loadBankV3Rows, planBankV4 } from './bank-v4-upgrade'

interface SavedAnswer {
  id: string
  createdAt: Date
  questionId: string | null
  selectedOption: number
}

interface SavedPortion {
  id: string
  userId: string
  completedAt: Date | null
  createdAt: Date
  questionBankVersion: number
  isValid: boolean
  scores: string | null
  answers: SavedAnswer[]
  skippedQuestions: { id: string; questionId: string }[]
}

export interface BankAuditSnapshot {
  userIds: string[]
  questions: ReturnType<typeof loadBankV3Rows>
  portions: SavedPortion[]
}

export function assertSameBankSnapshot(before: BankAuditSnapshot, after: BankAuditSnapshot): string {
  const digest = (snapshot: BankAuditSnapshot) => createHash('sha256').update(JSON.stringify(snapshot)).digest('hex')
  const hash = digest(before)
  if (hash !== digest(after)) { throw new Error('Снимки расходятся: изменились вопросы, ответы или даты') }
  return hash
}

const answerOrder = (a: SavedAnswer, b: SavedAnswer) =>
  a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id, 'en')

export function summarizeBankImpact(snapshot: BankAuditSnapshot) {
  planBankV4(loadBankV3Rows(), snapshot.questions, 'upgrade')
  const questions = snapshot.questions.map((row) => ({ ...row, options: JSON.parse(row.options) as QuizOptionData[] }))
  const byId = new Map(questions.map((question) => [question.id, question]))
  const byUser = new Map<string, SavedPortion[]>()
  for (const portion of snapshot.portions) {
    const list = byUser.get(portion.userId) ?? []
    list.push(portion)
    byUser.set(portion.userId, list)
  }
  let affectedLatest = 0
  let affectedHistory = 0
  let affectedPoints = 0
  let maxLatestDelta = 0
  let maxHistoryDelta = 0
  for (const userId of snapshot.userIds) {
    const after = byUser.get(userId) ?? []
    // Сценарий банка 3 содержит те же даты и только ответы, доступные до перехода.
    const before = after.map((portion) => portion.questionBankVersion < 4 ? portion : { ...portion, answers: [] })
    const latestBefore = scoreCumulativeAnswers(
      before.flatMap(({ answers }) => answers).sort(answerOrder),
      byId,
      BANK_SCORING_DATA_V1,
    ).scores
    const latestAfter = scoreCumulativeAnswers(
      after.flatMap(({ answers }) => answers).sort(answerOrder),
      byId,
      BANK_V4_SCORING_DATA_V2,
    ).scores
    if (changedProfileScales(latestBefore, latestAfter).length || Boolean(latestBefore) !== Boolean(latestAfter)) {
      affectedLatest++
    }
    for (const code of ALL_SCALE_CODES) {
      maxLatestDelta = Math.max(
        maxLatestDelta,
        Math.abs((latestBefore?.normalized[code] ?? 0) - (latestAfter?.normalized[code] ?? 0)),
      )
    }

    const priorPoints = buildProfileHistory(before, questions, BANK_SCORING_DATA_V1)
    const updatedPoints = buildProfileHistory(after, questions, BANK_V4_SCORING_DATA_V2)
    if (priorPoints.length !== updatedPoints.length) { throw new Error('При сравнении изменилось число порций') }
    let changed = false
    for (const [index, point] of priorPoints.entries()) {
      const current = updatedPoints[index]
      if (point.id !== current?.id || +point.completedAt !== +current.completedAt) {
        throw new Error('При сравнении изменилась дата порции')
      }
      let pointChanged = false
      for (const code of ALL_SCALE_CODES) {
        const previous = point.profile
        const next = current.profile
        const delta = Math.abs((previous?.normalized[code] ?? 0) - (next?.normalized[code] ?? 0))
        maxHistoryDelta = Math.max(maxHistoryDelta, delta)
        if (
          delta > 0 || previous?.confidence[code] !== next?.confidence[code]
          || Boolean(previous?.relevantCounts[code]) !== Boolean(next?.relevantCounts[code])
        ) { pointChanged = true }
      }
      if (pointChanged) {
        changed = true
        affectedPoints++
      }
    }
    if (changed) { affectedHistory++ }
  }
  return {
    accounts: snapshot.userIds.length,
    portions: snapshot.portions.length,
    completedPortions: snapshot.portions.filter(({ completedAt }) => completedAt).length,
    answers: snapshot.portions.reduce((count, { answers }) => count + answers.length, 0),
    skipped: snapshot.portions.reduce((count, { skippedQuestions }) => count + skippedQuestions.length, 0),
    affectedLatest,
    affectedHistory,
    affectedPoints,
    maxLatestDelta: Math.round(maxLatestDelta * 10) / 10,
    maxHistoryDelta: Math.round(maxHistoryDelta * 10) / 10,
  }
}

export async function readBankImpact(db: ZenStackClient<typeof schema>) {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY`
    const readSnapshot = async (): Promise<BankAuditSnapshot> => {
      const users = await tx.user.findMany({ select: { id: true }, orderBy: { id: 'asc' } })
      const questions = await tx.quizQuestion.findMany({ orderBy: { id: 'asc' } })
      const portions = await tx.quizSession.findMany({
        orderBy: [{ completedAt: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          userId: true,
          completedAt: true,
          createdAt: true,
          questionBankVersion: true,
          isValid: true,
          scores: true,
          answers: {
            select: { id: true, createdAt: true, questionId: true, selectedOption: true },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
          skippedQuestions: { select: { id: true, questionId: true }, orderBy: { id: 'asc' } },
        },
      })
      return { userIds: users.map(({ id }) => id), questions, portions }
    }
    const before = await readSnapshot()
    const summary = summarizeBankImpact(before)
    return { ...summary, snapshotSha256: assertSameBankSnapshot(before, await readSnapshot()) }
  })
}
