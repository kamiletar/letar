import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import { createTranslator, NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import en from '../../../messages/en.json'
import ru from '../../../messages/ru.json'
import HomePage, { generateMetadata } from './page'

const data = vi.hoisted(() => ({
  read: vi.fn(),
  questions: vi.fn(),
  progress: vi.fn(),
  consent: vi.fn(),
  replace: vi.fn(),
}))
vi.mock('./_lib/home-progress', () => ({ readHomeProgress: data.read }))
vi.mock(
  './_actions/quiz.action',
  () => ({ getRandomQuestionsAction: data.questions, getQuizProgressAction: data.progress }),
)
vi.mock('./_actions/disclaimer.action', () => ({ getDisclaimerStatusAction: data.consent }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: data.replace }) }))
vi.mock('next-intl/server', () => ({
  getTranslations: ({ locale, namespace }: { locale: string; namespace: 'home' }) =>
    createTranslator({ locale, namespace, messages: locale === 'ru' ? ru : en }),
  setRequestLocale: vi.fn(),
}))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ prefetch, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => (
    <a {...props} data-prefetch={String(prefetch)} />
  ),
}))

const guest = { userId: null, progress: null, unavailable: false }
const progress = {
  totalAnswered: 100,
  totalSkipped: 0,
  totalQuestions: 100,
  coveragePercent: 100,
  availableCount: 1,
  hasOnlyUpdatedQuestions: true,
  sessionsCount: 1,
}
beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})

async function page(locale: 'ru' | 'en') {
  return (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={locale === 'ru' ? ru : en}>
        {await HomePage({ params: Promise.resolve({ locale }) })}
      </NextIntlClientProvider>
    </ChakraProvider>
  )
}

it.each(['ru', 'en'] as const)(
  '%s: корень просматривается без выдачи вопросов и читает явный заголовок',
  async (locale) => {
    data.read.mockResolvedValueOnce(guest)
    const messages = locale === 'ru' ? ru : en
    render(await page(locale))
    expect(screen.getByRole('heading', { name: messages.quiz.intro.title, level: 1 })).toBeVisible()
    expect(screen.getByRole('link', { name: messages.home.action.start })).toHaveAttribute('data-prefetch', 'false')
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(data.read).toHaveBeenCalledOnce()
    expect(data.questions).not.toHaveBeenCalled()
    expect(data.progress).not.toHaveBeenCalled()
    expect(data.consent).not.toHaveBeenCalled()
    const metadata = await generateMetadata({ params: Promise.resolve({ locale }) })
    expect(metadata.title).toEqual({ absolute: messages.home.metaTitle })
    expect(metadata.description).toEqual(messages.home.metaDescription)
  },
)

it('при смене сессии не оставляет на главной счётчики предыдущего владельца', async () => {
  data.read
    .mockResolvedValueOnce({ ...guest, userId: 'first', progress })
    .mockResolvedValueOnce({ ...guest, userId: 'second', unavailable: true })
  const view = render(await page('en'))
  expect(screen.getByRole('link', { name: en.quiz.intro.answerUpdated })).toBeVisible()
  view.rerender(await page('en'))
  expect(screen.getByText(en.home.progressUnavailable)).toBeVisible()
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: en.home.action.open })).toBeVisible()
  expect(data.questions).not.toHaveBeenCalled()
})
