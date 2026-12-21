import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { beforeEach, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import { readPracticeBookmark, resolvePracticeBookmark, savePracticeBookmark } from '../_lib/practice-bookmark'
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
vi.mock(
  '@/i18n/navigation',
  () => ({ Link: ({ href, children }: React.ComponentProps<'a'>) => <a href={'/en' + href}>{children}</a> }),
)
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
  CumulativeProfile: (
    { userId, children, cover }: { userId: string; children?: React.ReactNode; cover?: React.ReactNode },
  ) => (
    <>
      {cover}
      <div>Report for {userId}</div>
      {children}
    </>
  ),
}))
vi.mock('./_components/profile-change-summary', () => ({
  ProfileChangeSummary: ({ snapshots }: { snapshots: unknown[] }) => <div>Summary points: {snapshots.length}</div>,
}))

const props = { params: Promise.resolve({ locale: 'en' }) }
const owner = { user: { id: 'fixture-owner' } }

async function profile() {
  return (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="en" messages={en}>{await ProfilePage(props)}</NextIntlClientProvider>
    </ChakraProvider>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

it('возвращает практику перед отчётом, меняет отметку и удаляет её с закладкой', async () => {
  mocks.session.mockResolvedValue(owner)
  mocks.progress.mockResolvedValue({ cumulativeScores: { normalized: {} }, sessionsCount: 1 })
  savePracticeBookmark(owner.user.id, 'OBC', 0)
  render(await profile())
  const title = screen.getByText(en.practiceBookmark.title)
  expect(title.compareDocumentPosition(screen.getByText('Report for fixture-owner')) & Node.DOCUMENT_POSITION_FOLLOWING)
    .toBeTruthy()
  for (const key of ['later', 'hard', 'helped'] as const) {
    const button = screen.getByRole('button', { name: en.practiceBookmark[key] })
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(en.practiceBookmark.next[key])).toBeVisible()
    expect(resolvePracticeBookmark(readPracticeBookmark(owner.user.id))?.outcome).toEqual(key)
  }
  fireEvent.click(screen.getByRole('button', { name: en.practiceBookmark.remove }))
  expect(readPracticeBookmark(owner.user.id)).toBeNull()
  expect(screen.getByRole('heading', { name: en.profilePage.title })).toHaveFocus()
})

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
