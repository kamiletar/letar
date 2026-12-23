import { beforeEach, expect, it, vi } from 'vitest'
import { computeScoresCore } from '../_lib/scoring-core'
import { getQuizChangesAction } from './result-history.action'

const mocks = vi.hoisted(() => ({
  sessions: vi.fn(),
  snapshots: vi.fn(),
}))

vi.mock('@/lib/auth', () => ({
  getSession: async () => ({ user: { id: 'owner' } }),
  getDbUser: async () => ({ id: 'owner' }),
}))
vi.mock('@/lib/db', () => ({ getEnhancedPrisma: () => ({ quizSession: { findMany: mocks.sessions } }) }))
vi.mock('next-intl/server', () => ({ getLocale: async () => 'ru' }))
vi.mock('../_lib/profile-history', () => ({ buildProfileHistory: mocks.snapshots }))

const rows = ['first', 'current', 'later'].map((id, i) => ({
  id,
  completedAt: new Date(2026, 7, 30, 10, i),
  answers: [],
  questionBankVersion: 4,
}))
const empty = computeScoresCore([])
function snapshot(index: number, count: number) {
  return {
    ...rows[index],
    profile: {
      ...empty,
      relevantCounts: { ...empty.relevantCounts, ALX: count, AVD: 17 },
      confidence: { ...empty.confidence, ALX: count >= 15 ? 'moderate' : 'low', AVD: 'moderate' },
      normalized: { ...empty.normalized, ALX: 80, AVD: 81 },
    },
  }
}
const input = { ownerId: 'owner', sessionId: 'current' }

beforeEach(() => {
  mocks.sessions.mockReset().mockResolvedValue(rows)
  mocks.snapshots.mockReset().mockReturnValue([snapshot(0, 13), snapshot(1, 17), snapshot(2, 24)])
})

it('не читает данные после смены пользователя и при неверном запросе', async () => {
  expect(await getQuizChangesAction({ ...input, ownerId: 'someone' })).toBeNull()
  expect(await getQuizChangesAction({ ...input, sessionId: '' })).toBeNull()
  expect(mocks.sessions).not.toHaveBeenCalled()
})

it('сопоставляет соседние порции по id и не повторяет уже доступный предварительный инсайт', async () => {
  const result = await getQuizChangesAction(input)
  expect(mocks.sessions).toHaveBeenCalledWith(
    expect.objectContaining({ where: { userId: 'owner', completedAt: { not: null } } }),
  )
  expect(result).toMatchObject({
    kind: 'compared',
    growth: { code: 'ALX', before: 13, after: 17 },
    insight: null,
    chapter: null,
  })
  expect(result).not.toHaveProperty('snapshots')
  expect(result).not.toHaveProperty('answers')
  expect(result).not.toHaveProperty('portions')
})

it('возвращает инсайт, когда сочетание шкал впервые появляется после новой порции', async () => {
  const previous = snapshot(0, 13)
  previous.profile.normalized.ALX = 40
  mocks.snapshots.mockReturnValue([previous, snapshot(1, 17)])

  expect(await getQuizChangesAction(input)).toMatchObject({
    kind: 'compared',
    insight: { id: 'pause', tentative: false },
  })
})

it('не обещает новую главу или балл при одном лишь росте числа ответов', async () => {
  mocks.snapshots.mockReturnValue([snapshot(0, 15), snapshot(1, 17)])
  expect(await getQuizChangesAction(input)).toMatchObject({
    kind: 'compared',
    growth: { code: 'ALX', before: 15, after: 17 },
    score: null,
    insight: null,
    chapter: null,
  })
})

it('различает измеренный ноль и пропуск, открывает только новую главу', async () => {
  const previous = snapshot(0, 13)
  const current = snapshot(1, 17)
  previous.profile.normalized.ALX = 0
  previous.profile.normalized.AVD = 0
  current.profile.normalized.AVD = 0
  mocks.snapshots.mockReturnValue([previous, current])
  expect(await getQuizChangesAction(input)).toMatchObject({
    score: { code: 'ALX', before: 0, after: 80 },
    chapter: { id: 'pause' },
    insight: null,
  })
  previous.profile.relevantCounts.ALX = 0
  expect(await getQuizChangesAction(input)).toMatchObject({ score: null })
})

it('не сравнивает разные методики, неизвестную порцию и пропуск', async () => {
  mocks.sessions.mockResolvedValueOnce([{ ...rows[0], questionBankVersion: 1 }, rows[1]])
  expect(await getQuizChangesAction(input)).toEqual({ kind: 'incompatible' })
  expect(await getQuizChangesAction({ ...input, sessionId: 'missing' })).toBeNull()
  mocks.snapshots.mockReturnValue([snapshot(0, 13), { ...rows[1], profile: null }])
  expect(await getQuizChangesAction(input)).toBeNull()
})
