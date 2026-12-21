import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider, useLocale } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import enMessages from '../../../../messages/en.json'
import ruMessages from '../../../../messages/ru.json'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { getPersonalityType, PERSONALITY_TYPES } from '../_data/personality-types'
import { readPracticeBookmark, resolvePracticeBookmark } from '../_lib/practice-bookmark'
import { QuizResults } from './quiz-results'

const changes = vi.hoisted(() => vi.fn())
vi.mock('../_actions/result-history.action', () => ({ getQuizChangesAction: changes }))

function openSection(id: string) {
  fireEvent.click(document.querySelector(`a[href="#${id}"]`)!)
}

const clinical = vi.hoisted(() => ({ value: false }))

vi.mock('@/app/_hooks/use-psychologist', () => ({ useShowClinicalNames: () => clinical.value }))
// Обёртка next-intl добавляет префикс для EN; простой <a href={href}> скрывал эту регрессию.
vi.mock('@/i18n/navigation', () => ({
  getPathname: ({ href, locale }: { href: string; locale: string }) => locale === 'en' ? '/en' : href,
  Link: ({ children, href }: { children: ReactNode; href: string }) => {
    const locale = useLocale()
    return <a href={locale === 'en' ? `/en${href}` : href}>{children}</a>
  },
}))
// Тяжёлые дочерние блоки не относятся к проверяемым строкам
vi.mock('./personality-radar-chart', () => ({
  PersonalityRadarChart: (
    { title, comparisonTitle, children }: Pick<
      React.ComponentProps<typeof import('./personality-radar-chart').PersonalityRadarChart>,
      'title' | 'comparisonTitle' | 'children'
    >,
  ) => (
    <>
      <div data-testid="chart">{title}{comparisonTitle}</div>
      {children}
    </>
  ),
}))
vi.mock('./hexagram-chart', () => ({ HexagramChart: () => null }))
vi.mock('./profile-details', () => ({
  ProfileDetails: () => (
    <>
      <h2 id="report-traits" tabIndex={-1}>Traits target</h2>
      <h2 id="report-scales" tabIndex={-1}>Scales target</h2>
    </>
  ),
}))
vi.mock('./psychologist-link-block', () => ({ PsychologistLinkBlock: () => null }))
vi.mock('./states-block', () => ({ StatesBlock: () => null }))
vi.mock('./safety-net-block', () => ({ SafetyNetBlock: () => null, DarkReassuranceNote: () => null }))
const share = vi.hoisted(() => vi.fn())
vi.mock('./share-result-button', () => ({
  ShareResultButton: (
    { shareText, getUrl }: React.ComponentProps<typeof import('./share-result-button').ShareResultButton>,
  ) => <button onClick={() => share({ text: shareText, url: getUrl?.() })}>Поделиться</button>,
}))
vi.mock('./achievement-card', () => ({ AchievementCard: () => null }))
vi.mock('./rank-badge', () => ({ RankBadge: () => null }))

const scores = Object.fromEntries(PERSONALITY_TYPES.map((t) => [t.code, 0])) as Record<PersonalityTypeCode, number>

function renderResults(locale: 'ru' | 'en', props: Partial<Parameters<typeof QuizResults>[0]> = {}) {
  const messages = locale === 'ru' ? ruMessages : enMessages
  return render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <QuizResults
          scores={{ ...scores, ...props.scores }}
          averagedScores={null}
          portion={{ answered: 12, skipped: 0, saveStatus: props.isAuthenticated === false ? 'inTab' : 'saved' }}
          onRestart={() => undefined}
          onContinue={() => undefined}
          progress={{
            totalAnswered: 630,
            totalQuestions: 2096,
            coveragePercent: 30,
            availableCount: 1466,
            hasOnlyUpdatedQuestions: false,
            sessionsCount: 1,
          }}
          xpCountedToday={false}
          {...props}
        />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
}

describe('QuizResults: строки интерфейса из messages', () => {
  function viewport(wide: boolean) {
    vi.stubGlobal('matchMedia', (media: string) => ({
      media,
      matches: wide,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  }

  beforeEach(() => {
    viewport(false)
    changes.mockReset()
  })

  it('показывает вводную гостю и владельцу независимо, даёт вернуться после скрытия', () => {
    localStorage.clear()
    const guest = renderResults('ru', { isAuthenticated: false })
    fireEvent.click(screen.getByText('Зачем продолжать и как сохранить?'))
    expect(screen.getByText(/Войдите или зарегистрируйтесь/)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Больше не показывать' }))
    guest.unmount()
    const again = renderResults('ru', { isAuthenticated: false })
    expect(screen.queryByRole('button', { name: 'Больше не показывать' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Как читать результаты' }))
    expect(screen.getByRole('button', { name: 'Больше не показывать' })).toBeVisible()
    again.unmount()
    renderResults('en', { isAuthenticated: true, userId: 'owner' })
    expect(screen.getByRole('button', { name: 'Don’t show again' })).toBeVisible()
    expect(screen.queryByText(/Sign in or register/)).toBeNull()
    localStorage.clear()
  })

  it('сбой сравнения можно повторить без повторной отправки ответов', async () => {
    changes.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({ kind: 'incompatible' })
    renderResults('ru', {
      userId: 'owner',
      savedSessionId: 'receipt',
      progress: { totalAnswered: 8, totalQuestions: 20, coveragePercent: 40, availableCount: 12, sessionsCount: 2 },
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Повторить сравнение' }))
    expect(await screen.findByText(/Методика изменилась/)).toBeVisible()
    expect(changes).toHaveBeenCalledTimes(2)
    expect(screen.getByText('Порция сохранена')).toBeVisible()
  })

  it.each(['ru', 'en'] as const)(
    '%s: связывает новую ситуацию с сохранённой порцией и позволяет продолжить',
    async (locale) => {
      changes.mockResolvedValue({
        kind: 'compared',
        growth: { code: 'ALX', before: 13, after: 17 },
        insight: { id: 'pause', tentative: false },
      })
      const onContinue = vi.fn()
      renderResults(locale, {
        userId: 'owner',
        savedSessionId: 'receipt',
        onContinue,
        progress: { totalAnswered: 8, totalQuestions: 20, coveragePercent: 40, availableCount: 12, sessionsCount: 2 },
      })
      const ru = locale === 'ru'
      const path = ru ? '/profile' : '/en/profile'
      expect(await screen.findByText(/13 → 17/)).toBeVisible()
      expect(changes).toHaveBeenCalledWith({ ownerId: 'owner', sessionId: 'receipt' })
      expect(document.querySelector(`a[href="${path}#scene-pause"]`)).toBeVisible()
      expect(document.querySelector(`a[href="${path}#axis-ALX"]`)).toBeVisible()
      expect(screen.getByRole('link', { name: ru ? 'Открыть профиль' : 'Open profile' })).toHaveAttribute('href', path)
      fireEvent.click(screen.getByRole('button', { name: ru ? 'Продолжить тест' : 'Continue test' }))
      expect(onContinue).toHaveBeenCalledOnce()
    },
  )

  it('связывает историю, карту и практику, различая пропуск и нулевой балл', async () => {
    viewport(true)
    const { container } = renderResults('ru', {
      scores: { ...scores, OBC: 60, PAR: 85 },
      relevantCounts: { PAR: 10, OBC: 12, INA: 3, HYI: 0, KAN: 1 },
    })
    openSection('situations')
    openSection('result-story')
    const practice = container.querySelector('[data-horizon="chapter"] #result-practice')!
    expect(practice).toBeVisible()
    const text = practice.textContent
    fireEvent.change(screen.getByRole('combobox', { name: ruMessages.quiz.portionSummary.choose }), {
      target: { value: 'OBC' },
    })
    expect(practice.textContent).not.toEqual(text)
    fireEvent.click(document.querySelector('[data-trait-review] a[href="#quiz-result-radar"]')!)
    expect(container.querySelector('[data-report-charts]')).toBeVisible()
    const scale = screen.getByRole('combobox', { name: 'Выберите шкалу' })
    expect(scale).toHaveValue('OBC')
    fireEvent.change(scale, { target: { value: 'INA' } })
    expect(container.querySelector('[data-result-reading]')).toHaveTextContent(/0%.*Ответов: 3/)
    fireEvent.change(scale, { target: { value: 'HYI' } })
    expect(container.querySelector('[data-result-reading]')).toHaveTextContent(/Нет данных.*Ответов: 0/)
    fireEvent.click(screen.getByRole('button', { name: 'Триады' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Триады' })).toHaveAttribute('aria-pressed', 'true'))
    expect(screen.getByText(ruMessages.profileSections.hexagramPartial)).toBeVisible()
    const partial = container.querySelector('[data-partial-triads]')!
    expect(partial.querySelector('[data-axis="KAN"]')).toHaveTextContent(/0%.*Ответов: 1/)
    expect(partial.querySelector('[data-axis="HUM"]')).toHaveTextContent('Нет данных')
    fireEvent.click(screen.getByRole('button', { name: 'Радар' }))
    expect(screen.getByTestId('chart')).toBeVisible()
  })

  it.each(['ru', 'en'] as const)('%s: меняет ситуацию вместе с чертой и сохраняет её практику', (locale) => {
    const ru = locale === 'ru'
    const messages = ru ? ruMessages : enMessages
    const userId = 'review-owner'
    localStorage.clear()
    renderResults(locale, {
      isAuthenticated: true,
      userId,
      scores: { ...scores, PAR: 75, OBC: 65, SZD: 100, DEP: 0 },
      relevantCounts: { PAR: 9, OBC: 15, SZD: 2, DEP: 10 },
    })
    openSection('result-story')
    const summary = within(document.querySelector<HTMLElement>('[data-trait-review]')!)
    const practice = within(document.getElementById('result-practice')!)
    const selector = summary.getByRole('combobox', { name: messages.quiz.portionSummary.choose })
    expect(selector).toHaveValue('PAR')
    expect(summary.getByText(ru ? 'Когда помогает' : 'When it helps')).toBeVisible()
    expect(summary.getByText(ru ? 'Когда мешает' : 'When it gets in the way')).toBeVisible()
    fireEvent.change(selector, { target: { value: 'OBC' } })
    expect(summary.getByText(ru ? 'Ответов по шкале: 15' : 'Answers for this scale: 15')).toBeVisible()
    expect(summary.getByRole('link', { name: /65%/ })).toHaveAttribute('href', '#quiz-result-radar')
    expect(document.querySelector('[data-result-reading]')).toHaveTextContent('65%')
    fireEvent.click(practice.getByRole('button', { name: messages.practiceBookmark.save }))
    expect(practice.getByRole('button', { name: messages.practiceBookmark.saved })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    const bookmark = resolvePracticeBookmark(readPracticeBookmark(userId))
    expect(bookmark?.code).toBe('OBC')
    expect(practice.getByText(ru ? bookmark!.practice.text : bookmark!.practice.textEn)).toBeVisible()
    localStorage.clear()
  })
  it('при измеренном нуле показывает балл без персональной практики', () => {
    renderResults('ru', { relevantCounts: { PAR: 9 }, isAuthenticated: false })
    const summary = within(document.querySelector<HTMLElement>('.synthesis-overview')!)
    expect(summary.getByText(ruMessages.profileSections.zeroCharacterScores)).toBeVisible()
    expect(summary.queryByText(ruMessages.quiz.portionSummary.practice)).toBeNull()
  })

  it.each(['ru', 'en'] as const)('%s: открывает рабочие подсказки гостевой порции из обложки', (locale) => {
    const ru = locale === 'ru'
    const title = ru ? 'Как со мной работать' : 'How to work with me'
    renderResults(locale, {
      scores: { ...scores, INA: 86, KAN: 80 },
      averagedScores: { ...scores, AVD: 96 },
      relevantCounts: { INA: 7, KAN: 19, AVD: 19 },
      isAuthenticated: false,
    })
    const link = screen.getByRole('link', { name: title })
    expect(link).toHaveAttribute('href', '#work-with-me')
    fireEvent.click(link)
    const chapter = screen.getByRole('region', { name: title })
    expect(chapter).toHaveAttribute('data-horizon', 'chapter')
    expect(chapter).toHaveAttribute('data-print-hide')
    expect(within(chapter).getByRole('heading', { name: title })).toHaveAttribute('tabindex', '-1')
    expect(within(chapter).getByText(/INA.*86%/)).toBeVisible()
    expect(within(chapter).getByText(/Предварительно|Preliminary/)).toBeVisible()
    expect(within(chapter).getByText(/KAN.*80%/)).toBeVisible()
    expect(within(chapter).queryByText(/AVD/)).not.toBeInTheDocument()
    expect(document.querySelector('.synthesis-nav a[href="#my-instruction"]')).toBeVisible()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    window.history.replaceState(null, '', window.location.pathname)
  })

  it.each(['ru', 'en'] as const)('%s: подтверждает запись только сохранённой порции', (locale) => {
    const ru = locale === 'ru'
    const name = ru ? 'Эта порция' : 'This batch'
    const confirmation = ru ? 'Порция сохранена' : 'Batch saved'
    const saved = renderResults(locale)
    expect(within(screen.getByRole('region', { name })).getByText(confirmation)).toHaveAttribute('role', 'status')
    saved.unmount()
    const guest = renderResults(locale, { isAuthenticated: false })
    expect(within(screen.getByRole('region', { name })).queryByText(confirmation)).toBeNull()
    guest.unmount()
    renderResults(locale, { portion: { answered: 12, skipped: 3, saveStatus: 'failed' } })
    expect(within(screen.getByRole('region', { name })).queryByText(confirmation)).toBeNull()
  })

  it.each(['ru', 'en'] as const)('%s: после второй сохранённой порции ведёт к изменениям', (locale) => {
    const ru = locale === 'ru'
    const progress = { totalAnswered: 8, totalQuestions: 20, coveragePercent: 40, availableCount: 12, sessionsCount: 2 }
    renderResults(locale, { progress })
    openSection('full-report')
    expect(screen.getByRole('link', { name: ru ? 'Что добавилось' : 'What changed' })).toHaveAttribute(
      'href',
      (ru ? '' : '/en') + '/history#recent-profile-change',
    )
  })

  it('первая порция и ошибка остаются ссылкой на историю, гостю она не предлагается', () => {
    const progress = { totalAnswered: 8, totalQuestions: 20, coveragePercent: 40, availableCount: 12, sessionsCount: 1 }
    const first = renderResults('ru', { progress })
    openSection('full-report')
    expect(screen.getByRole('link', { name: 'История результатов' })).toHaveAttribute('href', '/history')
    first.unmount()
    const error = renderResults('ru', {
      progress: { ...progress, sessionsCount: 2 },
      portion: { answered: 8, skipped: 0, saveStatus: 'failed' },
    })
    expect(changes).not.toHaveBeenCalled()
    openSection('full-report')
    expect(screen.getByRole('link', { name: 'История результатов' })).toHaveAttribute('href', '/history')
    expect(screen.queryByRole('link', { name: 'Что добавилось' })).not.toBeInTheDocument()
    error.unmount()
    renderResults('ru', { isAuthenticated: false, progress })
    expect(screen.queryByRole('link', { name: 'История результатов' })).not.toBeInTheDocument()
  })

  it.each(['ru', 'en'] as const)('%s: приглашение содержит только URL главной текущего языка', (locale) => {
    const previousUrl = window.location.href
    const pathname = locale === 'ru' ? '/' : '/en'
    window.history.replaceState(null, '', pathname + '?x=1#quiz-results')
    try {
      share.mockClear()
      renderResults(locale, { isAuthenticated: false, scores: { ...scores, PAR: 47.15 } })
      openSection('full-report')
      fireEvent.click(screen.getByRole('button', { name: 'Поделиться' }))
      expect(share).toHaveBeenCalledExactlyOnceWith({
        text: locale === 'ru' ? 'Попробуйте Архетест.' : 'Try Archetest.',
        url: window.location.origin + pathname,
      })
    } finally {
      window.history.replaceState(null, '', previousUrl)
    }
  })

  it('на узком экране монтирует один текущий радар по переходу', async () => {
    renderResults('ru', { averagedScores: { ...scores, PAR: 70 } })
    expect(screen.queryByTestId('chart')).not.toBeInTheDocument()
    openSection('quiz-result-radar')
    const chart = await screen.findByTestId('chart')
    expect(chart).toHaveTextContent(ruMessages.quiz.results.currentSession)
    expect(chart).toHaveTextContent(ruMessages.quiz.results.averaged)
  })

  it('на широком экране сразу показывает один радар со сравнением', () => {
    viewport(true)
    renderResults('en', { averagedScores: { ...scores, PAR: 70 }, relevantCounts: { PAR: 12 } })
    openSection('quiz-result-radar')
    expect(screen.getByTestId('chart')).toHaveTextContent(enMessages.quiz.results.averaged)
    expect(screen.getByRole('region', { name: 'Radar' })).toContainElement(screen.getByTestId('chart'))
    const reading = document.querySelector('[data-result-reading]')!
    expect(reading.querySelector('.hz-self')).toHaveTextContent('0%')
    expect(reading.querySelector('.hz-self')).toHaveTextContent(enMessages.quiz.results.currentSession)
    expect(reading.querySelector('.hz-peer')).toHaveTextContent('70%')
    expect(reading.querySelector('.hz-peer')).toHaveTextContent(enMessages.quiz.results.averaged)
  })

  it.each(['ru', 'en'] as const)('%s: навигация меняет якорь и переводит фокус', async (locale) => {
    const ru = locale === 'ru'
    const previousUrl = window.location.href
    window.history.replaceState(null, '', '#quiz-results')
    try {
      renderResults(locale)
      openSection('full-report')
      const nav = within(screen.getByRole('navigation', { name: ru ? 'Разделы результата' : 'Result sections' }))
      expect(nav.queryByRole('link', { name: ru ? 'Практики' : 'Practices' })).toBeNull()
      const link = nav.getByRole('link', { name: ru ? 'Черты' : 'Traits' })
      expect(link).toHaveAttribute('href', '#report-traits')
      fireEvent.click(link)
      await waitFor(() => expect(screen.getByText('Traits target')).toHaveFocus())
      expect(window.location.hash).toBe('#report-traits')
      expect(link).toHaveAttribute('aria-current', 'location')
      fireEvent.click(screen.getByRole('link', { name: ru ? 'К сводке' : 'Back to summary' }))
      await waitFor(() => expect(document.getElementById('quiz-results')).toHaveFocus())
    } finally {
      window.history.replaceState(null, '', previousUrl)
    }
  })

  it.each(['ru', 'en'] as const)(
    '%s: гость может отменить замену результата или сохранить его через вход',
    async (locale) => {
      const onRestart = vi.fn()
      renderResults(locale, { isAuthenticated: false, onContinue: undefined, onRestart })
      openSection('full-report')
      const attempt = screen.getByRole('button', {
        name: locale === 'ru' ? 'Начать другую попытку' : 'Start another attempt',
      })
      fireEvent.click(attempt)
      const dialog = within(await screen.findByRole('dialog'))
      const save = dialog.getByRole('link', { name: locale === 'ru' ? 'Сохранить результат' : 'Save your result' })
      expect(new URL(save.getAttribute('href')!, 'https://archetest.letar.best').searchParams.get('callbackURL'))
        .toBe(`${locale === 'ru' ? '' : '/en'}/test#quiz-results`)
      fireEvent.click(dialog.getByRole('button', { name: locale === 'ru' ? 'Отмена' : 'Cancel' }))
      expect(onRestart).not.toHaveBeenCalled()
    },
  )

  it.each(['ru', 'en'] as const)(
    '%s: сводка с покрытием и предупреждением выше единственной ссылки входа',
    (locale) => {
      renderResults(locale, {
        isAuthenticated: false,
        scores: { ...scores, PAR: 75, BAR: 50, SZD: 100 },
        relevantCounts: { PAR: 9, SZD: 1 },
        portion: { answered: 15, skipped: 2, saveStatus: 'inTab' },
      })
      const ru = locale === 'ru'
      const summary = screen.getByRole('region', { name: ru ? 'Эта порция' : 'This batch' })
      const type = getPersonalityType('PAR')
      openSection('result-story')
      const story = document.querySelector('[data-trait-review]')
      expect(story).toHaveTextContent(ru ? type.label : type.labelEn)
      expect(summary).toHaveTextContent(ru ? 'Ответов: 15' : 'Answered: 15')
      expect(summary).toHaveTextContent(ru ? 'Пропусков: 2' : 'Skipped: 2')
      expect(story).toHaveTextContent(ru ? 'Ответов по шкале: 9' : 'Answers for this scale: 9')
      expect(summary).toHaveTextContent(ru ? 'В этой вкладке' : 'In this tab')
      const warning = screen.getByText(ru ? /^Заметна выраженная переменчивость/ : /^Pronounced mood variability/)
      expect(warning.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      const links = screen.getAllByRole('link').filter((link) => link.getAttribute('href')?.startsWith('/sign-in'))
      expect(links).toHaveLength(1)
      expect(links[0]).toHaveAccessibleName(ru ? 'Войти и сохранить' : 'Sign in and save')
      const url = new URL(links[0].getAttribute('href')!, 'https://archetest.letar.best')
      expect(url.searchParams.get('callbackURL')).toBe(`${ru ? '' : '/en'}/test#quiz-results`)
      expect(summary.compareDocumentPosition(links[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    },
  )

  it.each(['ru', 'en'] as const)(
    '%s: один ответ с предварительным портретом, ошибка не считается сохранением',
    (locale) => {
      renderResults(locale, {
        scores: { ...scores, SZD: 100 },
        relevantCounts: { SZD: 1 },
        portion: { answered: 1, skipped: 49, saveStatus: 'failed' },
      })
      const ru = locale === 'ru'
      const summary = screen.getByRole('region', { name: ru ? 'Эта порция' : 'This batch' })
      expect(summary).toHaveTextContent(ru ? 'Не сохранено' : 'Not saved')
      openSection('situations')
      expect(document.getElementById('situations')).toHaveTextContent(ru ? /Мои реакции/ : /My reactions/)
      expect(document.querySelector('[data-trait-review]')).toHaveTextContent(
        (ru ? ruMessages : enMessages).quiz.portionSummary.few,
      )
      openSection('my-instruction')
      expect(document.getElementById('my-instruction')).toBeVisible()
      expect(screen.queryByRole('link', { name: ru ? 'Войти и сохранить' : 'Sign in and save' }))
        .not.toBeInTheDocument()
    },
  )

  it('RU: прогресс, кнопки, дисклеймер', () => {
    renderResults('ru')
    expect(screen.getByText('Есть ответы по 630 из 2096 позиций')).toBeTruthy()
    expect(screen.getByText('Доступно ещё 1466')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Пройти ещё 50 вопросов' })).toBeEnabled()
    openSection('full-report')
    expect(screen.getByText('XP за сегодня уже начислены.')).toBeVisible()
    expect(screen.getByText('Вернуться на главную')).toBeTruthy()
    expect(screen.getByText(/^Тест носит ориентировочный характер/)).toBeTruthy()
  })

  it('EN: прогресс, кнопки, дисклеймер', () => {
    renderResults('en')
    expect(screen.getByText('Answered bank positions: 630 of 2096')).toBeTruthy()
    expect(screen.getByText('1466 more available')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Answer 50 more questions' })).toBeEnabled()
    openSection('full-report')
    expect(screen.getByText('Today’s XP has already been awarded.')).toBeVisible()
    expect(screen.getByText('Back to main')).toBeTruthy()
    expect(screen.getByText(/^This test is indicative/)).toBeTruthy()
  })

  it('число кнопки «ещё» ограничено доступными вопросами', () => {
    renderResults('ru', {
      progress: {
        totalAnswered: 2080,
        totalQuestions: 2096,
        coveragePercent: 99,
        availableCount: 16,
        hasOnlyUpdatedQuestions: false,
        sessionsCount: 1,
      },
    })
    expect(screen.getByRole('button', { name: 'Пройти ещё 16 вопросов' })).toBeEnabled()
  })

  it.each(['ru', 'en'] as const)('%s: показывает одну кнопку при 100% и доступной замене', (locale) => {
    const messages = locale === 'ru' ? ruMessages : enMessages
    renderResults(locale, {
      progress: {
        totalAnswered: 100,
        totalQuestions: 100,
        coveragePercent: 100,
        availableCount: 1,
        sessionsCount: 3,
        hasOnlyUpdatedQuestions: true,
      },
    })
    openSection('full-report')
    expect(screen.getByText(messages.quiz.intro.updatedAvailable)).toBeVisible()
    expect(screen.getByRole('button', { name: messages.quiz.intro.answerUpdated })).toBeEnabled()
    expect(screen.queryByText(messages.quiz.intro.allAnswered)).not.toBeInTheDocument()
  })

  it.each([98, 100])('сообщает об исчерпании выдачи при %i ответах', (totalAnswered) => {
    renderResults('ru', {
      progress: {
        totalAnswered,
        totalQuestions: 100,
        coveragePercent: totalAnswered,
        availableCount: 0,
        sessionsCount: 3,
      },
    })
    openSection('full-report')
    expect(screen.getByText(ruMessages.quiz.intro.allAnswered)).toBeVisible()
    expect(screen.queryByRole('button', { name: /Пройти ещё/ })).not.toBeInTheDocument()
  })

  it('предупреждение BAR: мягкая формулировка для пользователя, клиническая — для психолога', () => {
    clinical.value = false
    const user = renderResults('ru', { scores: { ...scores, BAR: 50 } })
    expect(screen.getByText(/^Заметна выраженная переменчивость настроения/)).toBeTruthy()
    user.unmount()

    clinical.value = true
    renderResults('en', { scores: { ...scores, BAR: 50, BOR: 45, DPR: 45 } })
    expect(screen.getByText(/^High bipolar scale score/)).toBeTruthy()
    expect(screen.getByText(/^High scores on both borderline and bipolar scales/)).toBeTruthy()
    expect(screen.getByText(/^Chronic pessimism \(DPR\)/)).toBeTruthy()
    clinical.value = false
  })

  it('шкалы с низкой достоверностью: заголовок и подсказка на обоих языках', () => {
    const confidence = Object.fromEntries(PERSONALITY_TYPES.map((t) => [t.code, 'low'])) as never
    const ru = renderResults('ru', { confidence, relevantCounts: { PAR: 1, SZD: 0 } })
    expect(screen.getByText('Предварительные результаты · 1')).toBeTruthy()
    ru.unmount()
    renderResults('en', { confidence, relevantCounts: { PAR: 1, SZD: 0 } })
    expect(screen.getByText('Preliminary results · 1')).toBeTruthy()
  })
})
