import type { getEnhancedPrisma } from '@/lib/db'
import { bankV4Replacements, getBankSlot } from '../_data/bank-v4/registry'
import { isBankV5Addition } from '../_data/bank-v5'
import { type Evidence, selectEvidence } from './answer-evidence'
import { appendCumulativeAnswer, type CumulativeAnswer } from './cumulative-answers'
import { getLeadingCharacterTraits } from './profile-sections'
import type { QuizBankVersion } from './quiz-bank-schema'
import {
  type AnsweredQuestionInput,
  computeScoresCore,
  type QuizOptionData,
  scoringByBank,
  type ScoringData,
} from './scoring-core'

type ScoringDb = ReturnType<typeof getEnhancedPrisma>

type StoredProfileAnswer = { questionId: string | null; selectedOption: number }
type ProfileQuestion = Omit<CumulativeAnswer, 'selectedOption'>

function latestAnswers(
  answers: readonly StoredProfileAnswer[],
  questions: ReadonlyMap<string, ProfileQuestion>,
) {
  const latest = new Map<string, CumulativeAnswer>()
  for (const { questionId, selectedOption } of answers) {
    const question = questionId ? questions.get(questionId) : undefined
    if (question) { appendCumulativeAnswer(latest, question, selectedOption) }
  }
  return [...latest.values()]
}

function summarize(latest: CumulativeAnswer[], data?: ScoringData) {
  return { totalAnswered: latest.length, scores: latest.length ? computeScoresCore(latest, data) : null }
}

export function scoreCumulativeAnswers(
  answers: readonly StoredProfileAnswer[],
  questions: ReadonlyMap<string, ProfileQuestion>,
  data?: ScoringData,
) {
  return summarize(latestAnswers(answers, questions), data)
}

/** Авторитетный подсчёт по сохранённым ключам вопросов. */
const replacedOriginals = new Set(bankV4Replacements.map(({ originalId }) => originalId))

export async function calculateScores(
  answers: { questionId: string; selectedOption: number }[],
  db: ScoringDb,
  skipped: string[],
  bankVersion: QuizBankVersion,
) {
  const ids = [...answers.map(({ questionId }) => questionId), ...skipped]
  if (new Set(ids).size !== ids.length) { return null }
  if (bankVersion < 5 && ids.some(isBankV5Addition)) { return null }
  if (ids.some((id) => bankVersion === 3 ? getBankSlot(id) !== id : replacedOriginals.has(id))) { return null }
  const questions = await db.quizQuestion.findMany({
    where: { id: { in: ids } },
    select: { id: true, sortOrder: true, options: true },
  })
  if (questions.length !== ids.length) { return null }
  const questionsById = new Map(
    questions.map((q) => [q.id, { options: JSON.parse(q.options) as QuizOptionData[], sortOrder: q.sortOrder }]),
  )
  const answered: AnsweredQuestionInput[] = []
  for (const { questionId, selectedOption } of answers) {
    const question = questionsById.get(questionId)
    if (!question?.options[selectedOption]) { return null }
    answered.push({ ...question, selectedOption })
  }
  return computeScoresCore(answered, scoringByBank[bankVersion])
}

export async function readProfileInputs(db: ScoringDb, userId: string, beforeBank?: number) {
  const records = await db.quizAnswer.findMany({
    where: { session: { userId, ...(beforeBank === undefined ? {} : { questionBankVersion: { lt: beforeBank } }) } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      questionId: true,
      question: { select: { id: true, sortOrder: true, options: true } },
      selectedOption: true,
    },
  })
  const questions = new Map<string, ProfileQuestion>()
  for (const { question } of records) {
    if (question && !questions.has(question.id)) {
      questions.set(question.id, { ...question, options: JSON.parse(question.options) as QuizOptionData[] })
    }
  }
  return { answers: records, questions }
}

/** Один снимок для экрана, отчёта и API. Повторный ответ заменяет предыдущий. */
export async function readCumulativeProfile(db: ScoringDb, userId: string, data?: ScoringData) {
  const { answers, questions } = await readProfileInputs(db, userId)
  return scoreCumulativeAnswers(answers, questions, data)
}

// Только для владельца. Общие отчёты и API не получают тексты ответов.
export async function readOwnerProfile(db: ScoringDb, userId: string) {
  const { answers, questions } = await readProfileInputs(db, userId)
  const latest = latestAnswers(answers, questions)
  const profile = summarize(latest)
  const { scores } = profile
  const evidence: Evidence = []
  if (scores) {
    const { leaders } = getLeadingCharacterTraits(scores.normalized, scores.relevantCounts, scores.confidence)
    const rows = selectEvidence(
      latest,
      new Map(latest.map((q) => [q.id, q.selectedOption])),
      leaders.map((l) => l.code),
    )
    if (rows.length) {
      const texts = await db.quizQuestion.findMany({
        where: { id: { in: rows.map((r) => r.question.id) } },
        select: { id: true, scenario: true, scenarioEn: true },
      })
      for (const { question, code, kind, answer, answerEn } of rows) {
        const item = texts.find((q) => q.id === question.id)
        if (item) {
          evidence.push({ code, kind, answer, answerEn, scenario: item.scenario, scenarioEn: item.scenarioEn })
        }
      }
    }
  }
  return { ...profile, evidence }
}
