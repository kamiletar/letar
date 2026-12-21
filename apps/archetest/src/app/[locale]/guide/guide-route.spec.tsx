import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import type { GuideProfileInput } from '../_lib/guide-profile'
import { savePendingQuiz } from '../_lib/quiz-pending'
import GuidePage from './page'

const mock = vi.hoisted(() => ({
  session: vi.fn(),
  progress: vi.fn(),
  refresh: vi.fn(),
  viewer: null as string | null,
}))
vi.mock('@/lib/auth', () => ({ getSession: mock.session }))
vi.mock(
  '@/lib/auth-client',
  () => ({ useSession: () => ({ data: mock.viewer ? { user: { id: mock.viewer } } : null, isPending: false }) }),
)
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mock.refresh }) }))
vi.mock('next-intl/server', () => ({ setRequestLocale: vi.fn() }))
vi.mock('../_actions/quiz.action', () => ({ getQuizProgressAction: mock.progress }))
vi.mock(
  '@/i18n/navigation',
  () => ({ Link: ({ href, children }: ComponentProps<'a'>) => <a href={href}>{children}</a> }),
)
vi.mock(
  '../_components/guide-reader',
  () => ({
    GuideReader: ({ owner, input }: { owner: string | null; input: GuideProfileInput }) => (
      <article aria-label={owner ?? 'guest'}>{JSON.stringify(input)}</article>
    ),
  }),
)

const page = (locale = 'en') => GuidePage({ params: Promise.resolve({ locale }) })
beforeEach(() => {
  vi.clearAllMocks()
  mock.viewer = null
  mock.session.mockResolvedValue(null)
  sessionStorage.clear()
})

it('показывает вымышленный пример и вход с возвратом на исходную локаль', async () => {
  const { rerender } = render(await page())
  expect(screen.getByText('Fictional example')).toBeVisible()
  expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/sign-in?callbackURL=%2Fen%2Fguide')
  expect(mock.progress).not.toHaveBeenCalled()
  rerender(await page('ru'))
  expect(screen.getByText('Вымышленный пример')).toBeVisible()
  expect(screen.getByRole('link', { name: /войти/i })).toHaveAttribute('href', '/sign-in?callbackURL=%2Fguide')
})

it('берёт только публичные оси владельца и скрывает результат при смене аккаунта', async () => {
  mock.viewer = 'owner'
  mock.session.mockResolvedValue({ user: { id: 'owner' } })
  mock.progress.mockResolvedValue({
    cumulativeScores: {
      normalized: { SZD: 77, RES_PHYS: 100 },
      relevantCounts: { SZD: 8, RES_PHYS: 6 },
      confidence: { SZD: 'low', RES_PHYS: 'high' },
    },
  })
  const element = await page()
  const view = render(element)
  expect(screen.getByRole('article', { name: 'owner' })).toHaveTextContent('"SZD":77')
  expect(screen.getByRole('article')).not.toHaveTextContent('RES_PHYS')
  mock.viewer = 'other'
  view.rerender(await page())
  expect(screen.queryByRole('article')).toBeNull()
  expect(mock.refresh).toHaveBeenCalled()
})

it('читает предварительный результат только из гостевой полной порции этой вкладки', async () => {
  const guest = {
    completed: true,
    userId: null,
    mode: 'full',
    seed: 12,
    bankVersion: 3,
    answers: [{ questionId: 'q', selectedOption: 0 }],
    skipped: [],
    mood: null,
    previewScores: { SZD: 81, RES_PHYS: 99 },
    previewRelevantCounts: { SZD: 1 },
  } as const
  savePendingQuiz({ ...guest, answers: [...guest.answers], skipped: [], userId: 'other' })
  const screen1 = render(await page())
  expect(screen.queryByRole('article')).toBeNull()
  screen1.unmount()
  savePendingQuiz({ ...guest, answers: [...guest.answers], skipped: [] })
  render(await page())
  expect(await screen.findByRole('article', { name: 'guest' })).toHaveTextContent('"SZD":81')
  expect(screen.getByRole('article')).not.toHaveTextContent('RES_PHYS')
})

it('не подменяет ошибку чтения профиля примером или гостевым результатом', async () => {
  mock.viewer = 'owner'
  mock.session.mockResolvedValue({ user: { id: 'owner' } })
  mock.progress.mockRejectedValueOnce(new Error('offline'))
  render(await page())
  expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible()
  expect(screen.queryByText('Fictional example')).toBeNull()
  expect(screen.queryByRole('article')).toBeNull()
})

it('короткий старый тест без полной порции не открывает личную инструкцию', async () => {
  savePendingQuiz({
    completed: true,
    mode: 'express',
    seed: 355,
    answers: [{ questionId: 'q', selectedOption: 1 }],
    skipped: [],
    mood: null,
    previewScores: { SZD: 80 },
  })
  render(await page())
  expect(screen.queryByRole('article')).toBeNull()
  expect(screen.getByRole('link', { name: 'Take the test' })).toBeVisible()
})
