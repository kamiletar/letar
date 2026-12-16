import { beforeEach, expect, it, vi } from 'vitest'
import { TestEntry } from '../_components/test-entry'
import { QUESTION_BANK_UNAVAILABLE } from '../_data/question-bank-version'

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  questions: vi.fn(),
  progress: vi.fn(),
  disclaimer: vi.fn(),
}))
vi.mock('@/lib/auth', () => ({ getSession: mocks.session }))
vi.mock('../_actions/quiz.action', () => ({
  getRandomQuestionsAction: mocks.questions,
  getQuizProgressAction: mocks.progress,
}))
vi.mock('../_actions/disclaimer.action', () => ({ getDisclaimerStatusAction: mocks.disclaimer }))
vi.mock('../_components/quiz-container', () => ({ QuizContainer: () => null }))

beforeEach(() => {
  vi.resetAllMocks()
  mocks.session.mockResolvedValue(null)
  mocks.questions.mockResolvedValue([{ id: 1 }])
})

it('читает порцию один раз и пропускает личные данные гостя', async () => {
  expect((await TestEntry()).props).toMatchObject({
    userId: null,
    questions: [{ id: 1 }],
    isAuthenticated: false,
    initialProgress: null,
    initialDisclaimerAccepted: false,
  })
  expect(mocks.questions).toHaveBeenCalledExactlyOnceWith(50)
  expect(mocks.progress).not.toHaveBeenCalled()
  expect(mocks.disclaimer).not.toHaveBeenCalled()
})

it('привязывает вступление к сессии владельца', async () => {
  mocks.session.mockResolvedValue({ user: { id: 'test-owner' } })
  mocks.progress.mockResolvedValue({ totalAnswered: 10 })
  mocks.disclaimer.mockResolvedValue(true)
  const entry = await TestEntry()
  expect(entry.key).toBe('test-owner')
  expect(entry.props).toMatchObject({
    userId: 'test-owner',
    isAuthenticated: true,
    initialProgress: { totalAnswered: 10 },
    initialDisclaimerAccepted: true,
  })
})

it('отличает пустую порцию от сбоя выдачи и не скрывает другие ошибки', async () => {
  mocks.questions.mockResolvedValueOnce([])
  expect((await TestEntry()).props).toMatchObject({ questions: [], initialBankUnavailable: false })
  mocks.questions.mockRejectedValueOnce(new Error(QUESTION_BANK_UNAVAILABLE))
  expect((await TestEntry()).props).toMatchObject({ questions: [], initialBankUnavailable: true })
  mocks.questions.mockRejectedValueOnce(new Error('Сбой вне банка'))
  await expect(TestEntry()).rejects.toThrow('Сбой вне банка')
})
