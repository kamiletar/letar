import { beforeEach, expect, it, vi } from 'vitest'
import { readHomeProgress } from './home-progress'

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  user: vi.fn(),
  db: vi.fn(),
  read: vi.fn(),
  profile: vi.fn(),
  notice: vi.fn(),
}))
vi.mock('@/lib/auth', () => ({ getSession: mocks.session, getDbUser: mocks.user }))
vi.mock('@/lib/db', () => ({ getEnhancedPrisma: mocks.db }))
vi.mock('./quiz-bank-progress', () => ({ readQuizBankProgress: mocks.read }))
vi.mock('./server-scoring', () => ({ readCumulativeProfile: mocks.profile }))
vi.mock('./scoring-notice', () => ({ getScoringNotice: mocks.notice }))
vi.mock('next/navigation', () => vi.importActual('next/navigation'))

const complete = {
  totalAnswered: 100,
  totalSkipped: 0,
  totalQuestions: 100,
  coveragePercent: 100,
  availableCount: 1,
  hasOnlyUpdatedQuestions: true,
  sessionsCount: 3,
}

beforeEach(() => vi.resetAllMocks())

it('у гостя и при ошибке сессии не читает счётчики', async () => {
  mocks.session.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('no session'))
  expect(await readHomeProgress()).toEqual({ userId: null, progress: null, unavailable: false })
  expect(await readHomeProgress()).toEqual({ userId: null, progress: null, unavailable: true })
  expect(mocks.db).not.toHaveBeenCalled()
  expect(mocks.read).not.toHaveBeenCalled()
  expect(mocks.profile).not.toHaveBeenCalled()
})

it('при смене аккаунта не раскрывает данные прежнего владельца', async () => {
  const first = { user: { id: 'first', name: 'Elena' } }
  const second = { user: { id: 'second' } }
  const completedAt = new Date('2026-11-01T09:00:00Z')
  const latest = vi.fn().mockResolvedValue({ completedAt, answeredCount: 12, id: 'private' })
  const db = { quizSession: { findFirst: latest } }
  mocks.session.mockResolvedValueOnce(first).mockResolvedValueOnce(second)
  mocks.db.mockReturnValue(db)
  mocks.read.mockResolvedValueOnce({ ...complete, extra: 'hidden' }).mockRejectedValueOnce(new Error('no counts'))
  mocks.profile.mockResolvedValue({ scores: null })
  mocks.notice.mockResolvedValue([])
  expect(await readHomeProgress()).toEqual({
    userId: first.user.id,
    progress: complete,
    unavailable: false,
    owner: { name: 'Elena', latest: { date: completedAt.toISOString(), answered: 12 }, trait: null, scoringNotice: [] },
  })
  expect(await readHomeProgress()).toEqual({ userId: second.user.id, progress: null, unavailable: true })
  expect(mocks.user.mock.calls).toEqual([[first], [second]])
  expect(mocks.read.mock.calls).toEqual([[db, 'first'], [db, 'second']])
  expect(mocks.profile.mock.calls).toEqual([[db, 'first']])
  expect(latest).toHaveBeenCalledWith(expect.objectContaining({
    where: { userId: 'first', completedAt: { not: null } },
  }))
})
