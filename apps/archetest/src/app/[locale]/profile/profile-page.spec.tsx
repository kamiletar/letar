import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ProfilePage from './page'

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  progress: vi.fn(),
  history: vi.fn(),
  redirect: vi.fn((href: string) => {
    throw new Error(href)
  }),
  questions: vi.fn(),
  disclaimer: vi.fn(),
  notice: vi.fn(),
}))

vi.mock('@/lib/auth', () => ({ getSession: mocks.session }))
vi.mock('@/i18n/navigation', () => ({ Link: () => null }))
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }))
vi.mock('next-intl/server', () => ({
  getTranslations: async () => (key: keyof typeof en.profilePage) => en.profilePage[key],
  setRequestLocale: vi.fn(),
}))
vi.mock('../_actions/quiz.action', () => ({
  getQuizProgressAction: mocks.progress,
  getRandomQuestionsAction: mocks.questions,
  acknowledgeScoringNoticeAction: mocks.notice,
}))
vi.mock('../_actions/disclaimer.action', () => ({ acceptDisclaimerAction: mocks.disclaimer }))
vi.mock('../_actions/result-history.action', () => ({ getResultHistoryAction: mocks.history }))
vi.mock('../_components/cumulative-profile', () => ({
  CumulativeProfile: ({ userId }: { userId: string }) => <div>Report for {userId}</div>,
}))
vi.mock('./_components/profile-actions', () => ({
  ProfileActions: ({ userId }: { userId: string }) => {
    const testHref = '/en/test'
    return <a href={testHref}>Go to test for {userId}</a>
  },
}))
vi.mock('./_components/profile-change-summary', () => ({
  ProfileChangeSummary: ({ snapshots }: { snapshots: unknown[] }) => <div>Summary points: {snapshots.length}</div>,
}))

const props = { params: Promise.resolve({ locale: 'en' }) }
const owner = { user: { id: 'fixture-owner' } }

async function profile() {
  return <ChakraProvider value={defaultSystem}>{await ProfilePage(props)}</ChakraProvider>
}

beforeEach(() => vi.clearAllMocks())

it('возвращает гостя в профиль на английском и не читает личный прогресс', async () => {
  mocks.session.mockResolvedValue(null)
  await expect(ProfilePage(props)).rejects.toThrow('/sign-in?callbackURL=%2Fen%2Fprofile')
  expect(mocks.progress).not.toHaveBeenCalled()
  expect(mocks.history).not.toHaveBeenCalled()
})

it('открывает профиль, даже если история недоступна', async () => {
  mocks.session.mockResolvedValue(owner)
  mocks.progress.mockResolvedValue({ cumulativeScores: { normalized: {} }, sessionsCount: 2 })
  mocks.history.mockRejectedValueOnce(new Error('history unavailable'))
  render(await profile())
  expect(screen.getByText('Report for fixture-owner')).toBeVisible()
  expect(screen.getByText('Summary points: 0')).toBeVisible()
})

it('показывает владельцу без результатов путь к тесту', async () => {
  mocks.session.mockResolvedValue(owner)
  mocks.progress.mockResolvedValue({ cumulativeScores: null, averagedScores: null })
  render(await profile())
  expect(screen.getByText(en.profilePage.empty)).toBeVisible()
  expect(screen.getByRole('link')).toHaveAttribute('href', '/en/test')
  expect(mocks.questions).not.toHaveBeenCalled()
  expect(mocks.disclaimer).not.toHaveBeenCalled()
})

it('при смене сессии убирает прежний отчёт и не подтверждает уведомление при чтении', async () => {
  mocks.session.mockResolvedValue(owner)
  mocks.progress.mockResolvedValue({ cumulativeScores: { normalized: {} }, scoringNotice: ['PAR'] })
  const view = render(await profile())
  expect(screen.getByText('Report for fixture-owner')).toBeVisible()
  mocks.session.mockResolvedValue({ user: { id: 'another-owner' } })
  view.rerender(await profile())
  expect(screen.queryByText('Report for fixture-owner')).not.toBeInTheDocument()
  expect(screen.getByText('Report for another-owner')).toBeVisible()
  expect(mocks.notice).not.toHaveBeenCalled()
})

it('показывает повтор при ошибке и отправляет к входу при истёкшей сессии', async () => {
  mocks.session.mockResolvedValue(owner)
  mocks.progress.mockRejectedValueOnce(new Error('internal fixture failure'))
  render(await profile())
  expect(screen.getByText(en.profilePage.unavailable)).toBeVisible()
  expect(screen.getByRole('link')).toHaveAttribute('href', '/en/profile')
  expect(screen.queryByText('internal fixture failure')).not.toBeInTheDocument()
  mocks.progress.mockResolvedValue(null)
  await expect(ProfilePage(props)).rejects.toThrow('/sign-in?callbackURL=%2Fen%2Fprofile')
})
