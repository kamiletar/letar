import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearLegacyExpressResult,
  clearPendingQuiz,
  readLegacyExpressResult,
  readPendingQuiz,
  savePendingQuiz,
} from './quiz-pending'
import { EXPRESS_RESULT_KEY, PENDING_QUIZ_KEY } from './storage-keys'

const pending = {
  completed: true as const,
  mode: 'full' as const,
  userId: null,
  seed: 42,
  answers: [{ questionId: 'q1', selectedOption: 1 }],
  skipped: [],
  mood: null,
  previewScores: { PAR: 50 },
}

it('после F5 в гостевом профиле остаются все счётчики общего вопроса', () => {
  const previewRelevantCounts = { PAR: 1, RES_PHYS: 1, RES_AFF: 1, SPEC_INT: 0 }
  savePendingQuiz({ ...pending, previewRelevantCounts })
  expect(readPendingQuiz(null)?.previewRelevantCounts).toEqual(previewRelevantCounts)
})

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

describe('Перенос результата из браузера', () => {
  it('читает прежний формат без изменения очереди полного теста', () => {
    savePendingQuiz(pending)
    localStorage.setItem(
      EXPRESS_RESULT_KEY,
      JSON.stringify({ seed: 35, answers: pending.answers, scores: { PAR: 50 } }),
    )
    expect(readLegacyExpressResult()).toMatchObject({ seed: 35, answers: pending.answers })
    expect(readPendingQuiz(null)).toEqual(pending)
    clearLegacyExpressResult(42)
    expect(readLegacyExpressResult()?.seed).toBe(35)
    clearLegacyExpressResult(35)
    expect(readLegacyExpressResult()).toBeNull()
    expect(readPendingQuiz(null)).toEqual(pending)
  })

  it('игнорирует повреждённые ответы', () => {
    localStorage.setItem(EXPRESS_RESULT_KEY, JSON.stringify({ seed: 35, answers: [] }))
    expect(readLegacyExpressResult()).toBeNull()
  })
})

describe('Завершённый результат перед входом', () => {
  it('отдельно хранит очередь 4 и запись прежнего формата другого владельца', () => {
    const old = { ...pending, userId: 'older' }
    sessionStorage.setItem(PENDING_QUIZ_KEY, JSON.stringify(old))
    const fresh = { ...pending, userId: 'newer', bankVersion: 4 as const }
    savePendingQuiz(fresh)
    expect(readPendingQuiz('older')).toEqual(old)
    expect(readPendingQuiz('newer')).toEqual(fresh)
    clearPendingQuiz('full', fresh.seed, 'newer')
    expect(readPendingQuiz('newer')).toBeNull()
    expect(readPendingQuiz('older')).toEqual(old)
  })
  it.each(['ru', 'en'] as const)('сохраняет измеренный ноль и покрытие (%s)', (locale) => {
    const result = {
      ...pending,
      locale,
      answers: ['q1', 'q2', 'q3'].map((questionId) => ({ questionId, selectedOption: 0 })),
      previewScores: { PAR: 0, HYI: 0 },
      previewRelevantCounts: { PAR: 3, HYI: 0 },
    }
    savePendingQuiz(result)
    expect(readPendingQuiz(null)).toEqual(result)
    savePendingQuiz({ ...result, userId: 'user-1' })
    expect(readPendingQuiz('user-2')).toBeNull()
  })

  it.each([-1, 0.5, 2, '1'])('отбрасывает только снимок с неверным покрытием (%s)', (count) => {
    sessionStorage.setItem(
      PENDING_QUIZ_KEY,
      JSON.stringify({
        ...pending,
        previewRelevantCounts: { PAR: count, HYI: 0 },
      }),
    )
    expect(readPendingQuiz(null)).toEqual(pending)
  })

  it.each([3, 4, 5] as const)('передаёт версию %i вместе с гостевой очередью', (bankVersion) => {
    savePendingQuiz({ ...pending, bankVersion })
    expect(readPendingQuiz('owner')?.bankVersion).toBe(bankVersion)
  })

  it('гостевые ответы доступны для привязки, личные — только своему аккаунту', () => {
    savePendingQuiz(pending)
    expect(readPendingQuiz(null)).toEqual(pending)
    expect(readPendingQuiz('user-1')).toEqual(pending)
    savePendingQuiz({ ...pending, userId: 'user-1' })
    expect(readPendingQuiz('user-1')?.seed).toBe(42)
    expect(readPendingQuiz(null)).toBeNull()
    expect(readPendingQuiz('user-2')).toBeNull()
  })

  it.each([
    '{',
    JSON.stringify({ ...pending, completed: undefined }),
    JSON.stringify({ ...pending, answers: [{ questionId: 'q1', selectedOption: 9 }] }),
    JSON.stringify({ ...pending, previewScores: { PAR: '50' } }),
  ])('не показывает повреждённый или незавершённый результат: %s', (raw) => {
    sessionStorage.setItem(PENDING_QUIZ_KEY, raw)
    expect(readPendingQuiz('user-1')).toBeNull()
  })

  it('сохраняет совместимость с завершённой очередью экспресса без настроения и предпросмотра', () => {
    sessionStorage.setItem(
      PENDING_QUIZ_KEY,
      JSON.stringify({
        completed: true,
        mode: 'express',
        seed: 42,
        answers: pending.answers,
      }),
    )
    expect(readPendingQuiz('user-1')).toMatchObject({ mode: 'express', mood: null, skipped: [] })
  })
})
