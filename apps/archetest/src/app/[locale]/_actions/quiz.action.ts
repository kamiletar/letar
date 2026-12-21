'use server'

import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma } from '@/lib/db'
import { createHash } from 'node:crypto'
import { z } from 'zod/v4'
import { matchesActiveBankV4 } from '../_data/bank-v4/registry'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { ALL_SCALE_CODES } from '../_data/personality-types'
import { QUESTION_BANK_UNAVAILABLE, QUESTION_BANK_VERSION } from '../_data/question-bank-version'
import { isValidityQuestion, VALIDITY_PER_SESSION } from '../_data/validity-checks'
import type { Evidence } from '../_lib/answer-evidence'
import { groupQuizCandidates, readQuizBankActivity, readQuizBankProgress } from '../_lib/quiz-bank-progress'
import { readCoverageSlots, selectQuizPortion } from '../_lib/quiz-selection'
import type { ReportMethodology } from '../_lib/result-report'
import type { QuizOptionData, QuizScores } from '../_lib/scoring-core'
import { countRelevantAnswered, getScaleBankCoverage, SCORING_VERSION } from '../_lib/scoring-core'
import { getScoringNotice } from '../_lib/scoring-notice'
import { calculateScores, readCumulativeProfile, readOwnerProfile } from '../_lib/server-scoring'
import { averageQuizPortions, comparableBankVersions } from '../_lib/session-average'
import { fisherYatesShuffle } from '../_lib/stratified-shuffle'
import { computeValidityFlags } from '../_lib/validity'
import { checkAndAwardAchievements } from './achievements.action'
import { recalcLeaderboardEntry } from './leaderboard.action'

// Ядро скоринга вынесено в _lib/scoring-core (этап 5.6, unit-тестируемо без next).
// Типы отсюда НЕ реэкспортируются: единственный источник — '../_lib/scoring-core'.
// Реэкспорт из 'use server'-модуля приглашал написать однажды value-импорт вместо
// type-импорта и утащить серверный код в клиентский бандл
// (см. .claude/docs/client-bundle-data-leaks.md).

/** Вопрос квиза для клиента */
export interface QuizQuestionDTO {
  id: string
  scenario: string
  scenarioEn: string
  options: QuizOptionData[]
}

/** Схема валидации ответа */
const AnswerSchema = z.object({
  questionId: z.string(),
  selectedOption: z.number().int().min(0).max(3),
})

/** Схема валидации данных квиза */
const SubmitQuizSchema = z
  .object({
    seed: z.number().int(),
    bankVersion: z.union([z.literal(3), z.literal(4)]).default(3),
    ownerId: z.string().min(1).optional(),
    mode: z.enum(['full', 'express']).default('full'),
    answers: z.array(AnswerSchema).min(1).max(100),
    /** ID пропущенных вопросов (видел и осознанно пропустил) */
    skipped: z.array(z.string().min(1)).max(100).optional().default([]),
    /** Mood check-in (этап 5.9.2): 1-3 по каждой оси циркумплекса, необязателен (можно пропустить) */
    moodValence: z.number().int().min(1).max(3).optional(),
    moodEnergy: z.number().int().min(1).max(3).optional(),
    /** Локаль прохождения (5.9.5): нормы ru/en считаются раздельно */
    locale: z.enum(['ru', 'en']).optional(),
  })
  .strip()

/**
 * Покрытие банка по всем шкалам ядра (0..1) для кумулятивного набора отвеченных
 * вопросов (этап 5.9.4, ачивка «Полная карта»). Async-обёртка над ядром scoring-core.
 *
 * Именно покрытие, а не достоверность: «полная карта» — это «прошёл всё, что есть
 * по каждой шкале», а достоверность отвечает на другой вопрос — «насколько точна
 * оценка» (и по редким шкалам банка её высокий уровень недостижим в принципе,
 * см. `confidenceFromCount`).
 */
export async function getCumulativeBankCoverage(answeredSortOrders: number[]): Promise<Record<string, number>> {
  const result: Record<string, number> = {}
  for (const code of ALL_SCALE_CODES) {
    result[code] = getScaleBankCoverage(code, answeredSortOrders)
  }
  return result
}

/** Результат сабмита */
export interface SubmitQuizResult {
  sessionId: string
  reportMethodology?: ReportMethodology
  scores: QuizScores
  averagedScores: Record<PersonalityTypeCode, number> | null
  newAchievements: string[]
  rankInfo: { rankCode: string; xp: number } | null
  /**
   * Вошла ли эта сессия в XP (5.9.3, гибрид): XP-гранула — сутки,
   * повторные порции дня XP не добавляют (но уточняют профиль)
   */
  xpCountedToday: boolean
  /** Прогресс после этой сессии */
  progress: {
    totalAnswered: number
    totalSkipped?: number
    totalQuestions: number
    coveragePercent: number
    availableCount: number
    hasOnlyUpdatedQuestions?: boolean
    sessionsCount: number
  } | null
}

/**
 * Получить случайные вопросы из БД.
 * Исключает вопросы, на которые пользователь уже ответил или пропустил в прошлых сессиях.
 */
export async function getRandomQuestionsAction(count = 50): Promise<QuizQuestionDTO[]> {
  const db = getEnhancedPrisma()
  const session = await getSession()

  const activity = session?.user?.id
    ? await readQuizBankActivity(getEnhancedPrisma(await getDbUser(session)), session.user.id)
    : { answered: new Set<string>(), skipped: new Set<string>(), historyComplete: false }
  const questions = await db.quizQuestion.findMany({
    where: { active: true },
    select: { id: true, scenario: true, scenarioEn: true, options: true, sortOrder: true },
  })
  if (QUESTION_BANK_VERSION === 4 && !matchesActiveBankV4(questions)) {
    throw new Error(QUESTION_BANK_UNAVAILABLE)
  }

  // Attention-check вопросы не участвуют в стратификации: инжектятся отдельно,
  // повторный показ между сессиями допустим (исключения excludeIds игнорируются)
  const candidates = groupQuizCandidates(questions, activity)
  const capacity = Math.max(1, count - VALIDITY_PER_SESSION)
  const slots = QUESTION_BANK_VERSION === 4 && capacity === 48 && activity.historyComplete && activity.answered.size
    ? readCoverageSlots(questions, activity.answered)
    : null
  const previous = slots?.size ? countRelevantAnswered([...slots.values()]) : null
  const selected = selectQuizPortion(candidates, capacity, Math.random, previous)
  if (selected.length === 0) { return [] }

  const validityQuestions = questions.filter(({ sortOrder }) => isValidityQuestion(sortOrder))
  const injected = fisherYatesShuffle([...validityQuestions]).slice(0, VALIDITY_PER_SESSION)

  return fisherYatesShuffle([...selected, ...injected]).map((q) => ({
    id: q.id,
    scenario: q.scenario,
    scenarioEn: q.scenarioEn,
    options: JSON.parse(q.options) as QuizOptionData[],
  }))
}

/** Сохранить результаты квиза */
export async function submitQuizAction(
  input: z.input<typeof SubmitQuizSchema>,
): Promise<{ data?: SubmitQuizResult; error?: string }> {
  const session = await getSession()
  if (!session) {
    return { error: 'unauthorized' }
  }

  const parsed = SubmitQuizSchema.safeParse(input)
  if (!parsed.success) {
    return { error: 'validation_error' }
  }

  const { seed, bankVersion, mode, ownerId, answers, skipped, moodValence, moodEnergy, locale } = parsed.data
  const userId = session.user.id
  if (ownerId !== undefined && ownerId !== userId) { return { error: 'unauthorized' } }
  const db = getEnhancedPrisma(await getDbUser(session))
  const scores = await calculateScores(answers, db, skipped, bankVersion)
  if (!scores) { return { error: 'validation_error' } }

  // Валидность протокола: attention-check'и + монотонность паттерна.
  // Невалидная сессия сохраняется (raw неприкосновенен), но помечается
  const validity = computeValidityFlags(scores.answersWithSortOrder)

  // Стабильный ID защищает одну порцию от конкурентного повтора. Поиск по seed также видит записи
  // от старого клиента, выполненные до появления стабильного ID.
  const id = `quiz-${createHash('sha256').update(JSON.stringify([userId, bankVersion, mode, seed])).digest('hex')}`
  const select = {
    id: true,
    completedAt: true,
    createdAt: true,
    isValid: true,
    answers: { select: { questionId: true, selectedOption: true } },
    skippedQuestions: { select: { questionId: true } },
  } as const
  const readAttempt = () =>
    db.quizSession.findFirst({
      where: { userId, seed, questionBankVersion: bankVersion, completedAt: { not: null } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select,
    })
  let quizSession = await readAttempt()
  if (!quizSession) {
    try {
      quizSession = await db.quizSession.create({
        select,
        data: {
          id,
          userId,
          seed,
          answeredCount: answers.length,
          skippedCount: skipped.length,
          scores: JSON.stringify(scores.raw),
          questionBankVersion: bankVersion,
          isValid: validity.isValid,
          validityFlags: JSON.stringify(validity),
          moodValence,
          moodEnergy,
          locale,
          completedAt: new Date(),
          answers: {
            create: answers.map((a, i) => ({
              questionIndex: i, // legacy-поле, используем порядковый индекс
              selectedOption: a.selectedOption,
              questionId: a.questionId,
            })),
          },
          // Пропущенные вопросы — в отдельную таблицу
          ...(skipped.length > 0
            ? {
              skippedQuestions: {
                create: skipped.map((questionId) => ({ questionId })),
              },
            }
            : {}),
        },
      })
    } catch (error) {
      quizSession = await readAttempt()
      if (!quizSession) { throw error }
    }
  }
  const storedAnswers = new Map(
    quizSession.answers.map(({ questionId, selectedOption }) => [questionId, selectedOption]),
  )
  const storedSkips = new Set(quizSession.skippedQuestions.map(({ questionId }) => questionId))
  if (
    storedAnswers.size !== answers.length
    || answers.some(({ questionId, selectedOption }) => storedAnswers.get(questionId) !== selectedOption)
    || storedSkips.size !== skipped.length || skipped.some((questionId) => !storedSkips.has(questionId))
  ) {
    return { error: 'validation_error' }
  }

  // Параллельно: среднее, достижения, лидерборд, прогресс.
  // XP/ачивки/лидерборд — только за валидные протоколы (защита данных и норм)
  const completedAt = quizSession.completedAt ?? quizSession.createdAt

  // 5.9.3 (гибрид): вошла ли сессия в XP — первая ли она валидная за текущие UTC-сутки
  const utcDayStart = new Date(
    Date.UTC(completedAt.getUTCFullYear(), completedAt.getUTCMonth(), completedAt.getUTCDate()),
  )

  const [averagedScores, newAchievements, rankInfo, progressData, earlierTodayCount] = await Promise.all([
    getAveragedScores(db, session.user.id),
    quizSession.isValid
      ? checkAndAwardAchievements(session.user.id, {
        answeredCount: answers.length,
        scores: scores.normalized,
        completedAt,
      })
      : Promise.resolve([]),
    quizSession.isValid ? recalcLeaderboardEntry(session.user.id) : Promise.resolve(null),
    readQuizBankProgress(db, session.user.id),
    // Валидные сессии этих UTC-суток, созданные ДО текущей (сама сессия уже в БД)
    db.quizSession.count({
      where: {
        userId: session.user.id,
        completedAt: { not: null },
        isValid: true,
        id: { not: quizSession.id },
        AND: [
          { createdAt: { gte: utcDayStart } },
          {
            OR: [{ createdAt: { lt: quizSession.createdAt } }, {
              createdAt: quizSession.createdAt,
              id: { lt: quizSession.id },
            }],
          },
        ],
      },
    }),
  ])

  return {
    data: {
      sessionId: quizSession.id,
      reportMethodology: {
        bankVersion,
        scoringVersion: bankVersion === 4 ? 2 : SCORING_VERSION,
        calculatedAt: new Date().toISOString(),
      },
      scores,
      averagedScores,
      newAchievements,
      rankInfo,
      progress: progressData,
      xpCountedToday: quizSession.isValid && earlierTodayCount === 0,
    },
  }
}

/**
 * Получить среднее по всем сессиям пользователя.
 * Усреднение проходит по нормализованным баллам из каждой сессии.
 * TODO: В будущем перейти на пересчёт через actual_max из QuizAnswer + perQuestionMax
 */
async function getAveragedScores(
  db: ReturnType<typeof getEnhancedPrisma>,
  userId: string,
): Promise<Record<PersonalityTypeCode, number> | null> {
  // Банк 3 и 4 сопоставимы после пересчёта собственных ответов каждой порции.
  const sessions = await db.quizSession.findMany({
    where: {
      userId,
      completedAt: { not: null },
      questionBankVersion: { in: comparableBankVersions(QUESTION_BANK_VERSION) },
      isValid: true,
    },
    select: {
      scores: true,
      questionBankVersion: true,
      isValid: true,
      answers: { select: { question: { select: { sortOrder: true } } } },
    },
  })
  return averageQuizPortions(sessions, QUESTION_BANK_VERSION)
}

/** Прогресс прохождения квиза пользователя */
export interface QuizProgress {
  evidence?: Evidence
  /** Сколько вопросов ответил всего (все сессии) */
  totalAnswered: number
  /** Сколько вопросов пропустил всего */
  totalSkipped: number
  /** Сколько всего активных вопросов в БД */
  totalQuestions: number
  /** Процент покрытия */
  coveragePercent: number
  /** Сколько новых вопросов доступно */
  availableCount: number
  /** Все доступные позиции ранее уже проходили, сейчас есть новые редакции. */
  hasOnlyUpdatedQuestions?: boolean
  scoringNotice?: PersonalityTypeCode[]
  reportMethodology?: ReportMethodology
  /** Число завершённых сессий */
  sessionsCount: number
  /** Накопительные баллы (по ВСЕМ ответам через все сессии) */
  cumulativeScores: QuizScores | null
  /** Усреднённые баллы (по сессиям) */
  averagedScores: Record<PersonalityTypeCode, number> | null
}

/**
 * Получить прогресс прохождения квиза.
 * Накопительные баллы считаются по ВСЕМ ответам из всех сессий (единый расчёт).
 */
export async function getQuizProgressAction(withExamples = false): Promise<QuizProgress | null> {
  const session = await getSession()
  if (!session?.user?.id) {
    return null
  }

  const db = getEnhancedPrisma(await getDbUser(session))

  const [progress, profile, scoringNotice] = await Promise.all([
    readQuizBankProgress(db, session.user.id),
    withExamples === true ? readOwnerProfile(db, session.user.id) : readCumulativeProfile(db, session.user.id),
    getScoringNotice(db, session.user.id),
  ])

  const averagedScores = progress.sessionsCount > 1 ? await getAveragedScores(db, session.user.id) : null

  return {
    ...progress,
    scoringNotice,
    reportMethodology: {
      bankVersion: QUESTION_BANK_VERSION,
      scoringVersion: SCORING_VERSION,
      calculatedAt: new Date().toISOString(),
    },
    ...('evidence' in profile && Array.isArray(profile.evidence) ? { evidence: profile.evidence } : {}),
    cumulativeScores: profile.scores,
    averagedScores,
  }
}

export async function acknowledgeScoringNoticeAction(): Promise<boolean> {
  const session = await getSession()
  if (!session || SCORING_VERSION < 2) { return false }
  const db = getEnhancedPrisma(await getDbUser(session))
  await db.user.updateMany({
    where: { id: session.user.id, scoringNoticeVersion: { lt: SCORING_VERSION } },
    data: { scoringNoticeVersion: SCORING_VERSION },
  })
  return true
}

/** Получить историю квизов пользователя */
export async function getQuizHistoryAction(): Promise<
  {
    sessions: Array<{
      id: string
      answeredCount: number
      scores: Record<PersonalityTypeCode, number> | null
      completedAt: Date | null
      createdAt: Date
      /** Версия банка вопросов — сессии разных версий несопоставимы на графиках */
      questionBankVersion: number
    }>
    averagedScores: Record<PersonalityTypeCode, number> | null
  } | null
> {
  const session = await getSession()
  if (!session) {
    return null
  }

  const db = getEnhancedPrisma(await getDbUser(session))
  const sessions = await db.quizSession.findMany({
    where: { userId: session.user.id, completedAt: { not: null } },
    select: {
      id: true,
      answeredCount: true,
      scores: true,
      completedAt: true,
      createdAt: true,
      questionBankVersion: true,
    },
    orderBy: { createdAt: 'desc' },
  })

  const parsed = sessions.map((s) => ({
    ...s,
    scores: s.scores ? (JSON.parse(s.scores) as Record<PersonalityTypeCode, number>) : null,
  }))

  const averagedScores = await getAveragedScores(db, session.user.id)

  return { sessions: parsed, averagedScores }
}
