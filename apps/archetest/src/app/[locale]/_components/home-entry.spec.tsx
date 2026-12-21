import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { type ComponentProps, StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { beforeEach, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import type { HomeProgress } from '../_lib/home-progress'
import { type QuizDraft, quizDraftKey } from '../_lib/quiz-draft'
import { HomeEntry } from './home-entry'

vi.mock('@/i18n/navigation', () => ({
  Link: ({ prefetch: _prefetch, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => <a {...props} />,
}))

const guest: HomeProgress = { userId: null, progress: null, unavailable: false }
const draftKey = quizDraftKey('full', null)
const draft: QuizDraft = {
  bankVersion: 4,
  seed: 1,
  currentIndex: 0,
  phase: 'quiz',
  mood: null,
  answers: [],
  skipped: [],
  questions: [{
    id: 'one',
    scenario: 'Synthetic',
    scenarioEn: 'Synthetic',
    options: [{ text: 'Yes', textEn: 'Yes', scoring: {} }],
  }],
}
const valid = JSON.stringify(draft)

function home(data: HomeProgress, locale: 'ru' | 'en' = 'en') {
  return (
    <StrictMode>
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale={locale} messages={locale === 'ru' ? ru : en}>
          <HomeEntry data={data}>
            <span>Fictional example</span>
          </HomeEntry>
        </NextIntlClientProvider>
      </ChakraProvider>
    </StrictMode>
  )
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

it.each([['ru', ru], ['en', en]] as const)(
  'показывает два пути рядом с продолжением теста на %s при сохранённом прогрессе',
  (locale, copy) => {
    render(home({
      ...guest,
      userId: 'owner',
      progress: {
        totalAnswered: 12,
        totalSkipped: 0,
        totalQuestions: 50,
        coveragePercent: 24,
        availableCount: 38,
        hasOnlyUpdatedQuestions: false,
        sessionsCount: 1,
      },
    }, locale))

    expect(screen.getByRole('link', { name: copy.home.action.resume })).toHaveAttribute('href', '/test')
    expect(screen.getByRole('link', { name: copy.home.action.profile })).toHaveAttribute('href', '/profile')
    expect(screen.getByRole('link', { name: copy.home.instruction })).toHaveAttribute('href', '/profile#my-instruction')
    expect(screen.getByRole('link', { name: copy.history.title })).toHaveAttribute('href', '/history')
    expect(screen.getByRole('link', { name: new RegExp(copy.home.together) })).toHaveAttribute('href', '/together')
    expect(screen.getByRole('link', { name: new RegExp(copy.journey.peer) })).toHaveAttribute('href', '/perspectives')
  },
)

it('сервер выдаёт ссылку сразу, клиент предлагает черновик без переноса и повторно проверяет на pageshow', () => {
  localStorage.setItem(draftKey, valid)
  expect(renderToString(home(guest))).toContain(en.home.action.start)
  const owner = { ...guest, userId: 'owner' }
  render(home(owner))
  expect(screen.getByRole('link', { name: en.home.action.resume })).toHaveAttribute('href', '/test')
  const summary = screen.getByText(en.quiz.intro.exampleSummary)
  fireEvent.click(summary)
  fireEvent(window, new Event('pageshow'))
  expect(summary.closest('details')).toHaveAttribute('open')
  expect(localStorage.getItem(draftKey)).toBe(valid)
  expect(localStorage.getItem(quizDraftKey('full', 'owner'))).toBeNull()
  expect(sessionStorage.length).toBe(0)
})

it('ставит незаписанный результат выше личного профиля', () => {
  sessionStorage.setItem(
    'quiz_pending:user:owner',
    JSON.stringify({
      completed: true,
      mode: 'full',
      seed: 1,
      answers: [{ questionId: 'one', selectedOption: 0 }],
    }),
  )
  render(home({
    ...guest,
    userId: 'owner',
    progress: {
      totalAnswered: 12,
      totalSkipped: 0,
      totalQuestions: 50,
      coveragePercent: 24,
      availableCount: 38,
      hasOnlyUpdatedQuestions: false,
      sessionsCount: 1,
    },
  }))
  expect(screen.getByRole('link', { name: en.home.action.save })).toHaveClass('hz-button')
  expect(screen.getByRole('link', { name: en.home.action.profile })).not.toHaveClass('hz-button')
})

it('изолирует аккаунты и не подменяет повреждённый личный черновик гостевым', () => {
  const view = render(home(guest))
  localStorage.setItem(quizDraftKey('full', 'first'), valid)
  localStorage.setItem(quizDraftKey('full', 'second'), '{broken')
  localStorage.setItem(draftKey, valid)
  view.rerender(home({ ...guest, userId: 'first' }))
  expect(screen.getByRole('link', { name: en.home.action.resume })).toBeVisible()
  view.rerender(home({ ...guest, userId: 'second' }))
  expect(screen.getByRole('link', { name: en.home.action.open })).toBeVisible()
  expect(localStorage.getItem(quizDraftKey('full', 'second'))).toBe('{broken')
  view.rerender(home({ ...guest, unavailable: true }))
  expect(screen.getByText(en.home.progressUnavailable)).toBeVisible()
  expect(screen.queryByRole('link', { name: en.home.action.resume })).not.toBeInTheDocument()
})

it('показывает гостевой результат без чтения чужой записи или изменения очереди', () => {
  const result = JSON.stringify({
    completed: true,
    mode: 'full',
    seed: 1,
    previewScores: { PAR: 99 },
    answers: [{ questionId: 'one', selectedOption: 0 }],
  })
  localStorage.setItem(draftKey, valid)
  sessionStorage.setItem('quiz_pending:user:other', result)
  const { container } = render(home(guest))
  expect(screen.getByRole('link', { name: en.home.action.resume })).toBeVisible()
  sessionStorage.setItem('quiz_pending:guest', result)
  fireEvent(window, new Event('pageshow'))
  expect(screen.getByRole('link', { name: en.home.action.result })).toHaveAttribute('href', '/test#quiz-results')
  expect(container).not.toHaveTextContent('99')
  expect(sessionStorage.getItem('quiz_pending:guest')).toBe(result)
  expect(sessionStorage.getItem('quiz_pending:user:other')).toBe(result)
})

it('оставляет серверное действие, когда закрыты оба хранилища', () => {
  const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('blocked')
  })
  try {
    render(home(guest))
    expect(screen.getByRole('link', { name: en.home.action.start })).toHaveAttribute('href', '/test')
  } finally {
    read.mockRestore()
  }
})
