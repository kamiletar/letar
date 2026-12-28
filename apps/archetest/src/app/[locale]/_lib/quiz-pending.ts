import { z } from 'zod/v4'
import { SCORED_SCALE_CODES } from '../_data/personality-types'
import { evidenceSchema } from './answer-evidence'
import { quizBankVersionSchema } from './quiz-bank-schema'
import { EXPRESS_RESULT_KEY, PENDING_QUIZ_KEY } from './storage-keys'

const previewRelevantCountsSchema = z.partialRecord(z.enum(SCORED_SCALE_CODES), z.number().int().min(0))

const pendingSchema = z.object({
  completed: z.literal(true),
  userId: z.string().nullable().optional(),
  mode: z.enum(['full', 'express']).default('full'),
  bankVersion: quizBankVersionSchema.optional(),
  calculatedAt: z.string().datetime().optional(),
  seed: z.number().int().min(1).max(2_000_000_000),
  answers: z.array(z.object({ questionId: z.string().min(1), selectedOption: z.number().int().min(0).max(3) }))
    .min(1).max(100),
  skipped: z.array(z.string()).max(100).default([]),
  mood: z.object({ valence: z.number().min(1).max(3), energy: z.number().min(1).max(3) }).nullable().default(null),
  locale: z.enum(['ru', 'en']).optional(),
  // Только предварительный показ: при сохранении сервер заново считает баллы из ответов.
  previewEvidence: evidenceSchema.optional().catch(undefined),
  previewScores: z.record(z.string(), z.number().min(0).max(100)).optional(),
  previewRelevantCounts: previewRelevantCountsSchema.optional().catch(undefined),
})

export type PendingQuiz = z.infer<typeof pendingSchema>

/** Результат прежней версии, который пользователь ещё не отправил в аккаунт. */
export function readLegacyExpressResult(): PendingQuiz | null {
  try {
    const raw = localStorage.getItem(EXPRESS_RESULT_KEY)
    if (!raw) { return null }
    const { seed, answers } = JSON.parse(raw)
    const parsed = pendingSchema.safeParse({ completed: true, mode: 'express', seed, answers })
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export function clearLegacyExpressResult(seed: number): void {
  try {
    if (readLegacyExpressResult()?.seed === seed) { localStorage.removeItem(EXPRESS_RESULT_KEY) }
  } catch {
    // Результат уже принят сервером.
  }
}

/** Чужой результат нельзя ни показывать, ни переносить в текущий аккаунт. */
function pendingKey(userId: string | null | undefined): string {
  return userId ? `${PENDING_QUIZ_KEY}:user:${userId}` : `${PENDING_QUIZ_KEY}:guest`
}

function readPendingEntry(userId: string | null): { key: string; pending: PendingQuiz } | null {
  try {
    const ownKey = pendingKey(userId)
    const own = sessionStorage.getItem(ownKey)
    const guestKey = pendingKey(null)
    const guest = userId && own === null ? sessionStorage.getItem(guestKey) : null
    const key = own !== null ? ownKey : guest !== null ? guestKey : PENDING_QUIZ_KEY
    const stored = own ?? guest ?? sessionStorage.getItem(PENDING_QUIZ_KEY)
    const parsed = pendingSchema.safeParse(stored ? JSON.parse(stored) : null)
    if (!parsed.success) { return null }
    const { previewRelevantCounts, ...pending } = parsed.data
    if (pending.userId && pending.userId !== userId) { return null }
    if (
      previewRelevantCounts && Object.values(previewRelevantCounts).every((count) => count <= pending.answers.length)
    ) {
      return { key, pending: { ...pending, previewRelevantCounts } }
    }
    return { key, pending }
  } catch {
    return null
  }
}

export function readPendingQuiz(userId: string | null): PendingQuiz | null {
  return readPendingEntry(userId)?.pending ?? null
}

export function savePendingQuiz(pending: PendingQuiz): void {
  try {
    const inherited = pending.userId ? readPendingEntry(pending.userId) : null
    const key = pendingKey(pending.userId)
    sessionStorage.setItem(key, JSON.stringify(pending))
    if (
      inherited && inherited.key !== key && inherited.pending.seed === pending.seed
      && inherited.pending.mode === pending.mode && inherited.pending.bankVersion === pending.bankVersion
    ) {
      sessionStorage.removeItem(inherited.key)
    }
  } catch {
    // При недоступном хранилище текущий экран результатов остаётся доступен.
  }
}

/** Успех отправки очищает только ту порцию, которую принял сервер. */
export function clearPendingQuiz(mode: PendingQuiz['mode'], seed: number, userId: string | null): void {
  const entry = readPendingEntry(userId)
  if (entry?.pending.mode !== mode || entry.pending.seed !== seed || (entry.pending.userId ?? null) !== userId) {
    return
  }
  try {
    sessionStorage.removeItem(entry.key)
  } catch {
    // Результат уже принят сервером.
  }
}
