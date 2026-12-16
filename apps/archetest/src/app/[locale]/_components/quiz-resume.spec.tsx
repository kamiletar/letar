import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import englishMessages from '../../../../messages/en.json'
import messages from '../../../../messages/ru.json'
import type { QuizProgress, QuizQuestionDTO } from '../_actions/quiz.action'
import { getRandomQuestionsAction, submitQuizAction } from '../_actions/quiz.action'
import { bankV4Replacements } from '../_data/bank-v4/registry'
import { DISCLAIMER_CONSENT_KEY } from '../_data/disclaimer'
import { getLeadingCharacterTraits, getProfileScale } from '../_lib/profile-sections'
import { readQuizDraft, saveQuizDraft } from '../_lib/quiz-draft'
import { readPendingQuiz, savePendingQuiz } from '../_lib/quiz-pending'
import { QuizContainer } from './quiz-container'

vi.mock('@/app/_components/ui/toaster', () => ({
  toaster: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}))
vi.mock(
  '@letar/ui',
  () => ({ StickyActionBar: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }),
)
vi.mock('../_actions/quiz.action', () => ({ submitQuizAction: vi.fn(), getRandomQuestionsAction: vi.fn() }))
vi.mock('../_lib/client-scoring', async (importOriginal) => ({
  ...await importOriginal<typeof import('../_lib/client-scoring')>(),
  computeClientScores: () => ({ PAR: 50 }),
}))
vi.mock('./quiz-intro', () => ({
  QuizIntro: (
    { onStart, onRetrySave, questionCount, bankUnavailable }: React.ComponentProps<
      typeof import('./quiz-intro').QuizIntro
    >,
  ) => (
    <>
      {bankUnavailable || questionCount > 0
        ? <button onClick={onStart}>Начать полный тест</button>
        : <output data-testid="exhausted">Нет доступных вопросов</output>}
      {onRetrySave && <button onClick={onRetrySave}>Повторить отправку</button>}
    </>
  ),
}))
vi.mock('./mood-check-in', () => ({
  MoodCheckIn: (
    { onSkip, onSubmit, onShowGuidance }: React.ComponentProps<typeof import('./mood-check-in').MoodCheckIn>,
  ) => (
    <>
      <button onClick={onSkip}>Пропустить настроение</button>
      <button onClick={() => onSubmit({ valence: 2, energy: 3 })}>Выбрать настроение</button>
      <button onClick={onShowGuidance}>Инструкция</button>
    </>
  ),
}))
vi.mock('./quiz-progress-bar', () => ({
  QuizProgressBar: ({ current, answered }: { current: number; answered: number }) => (
    <div data-testid="progress">{current}:{answered}</div>
  ),
}))
vi.mock('./quiz-question-card', () => ({
  QuizQuestionCard: (props: {
    scenario: string
    selectedOption?: number
    onAnswer: (index: number) => void
    onNext: () => void
    onSkip: () => void
    onPause?: () => void
    onAutoAdvanceChange?: (enabled: boolean) => void
  }) => (
    <div>
      <div data-testid="scenario">{props.scenario}</div>
      <div data-testid="selected">{props.selectedOption ?? 'нет'}</div>
      <button onClick={() => props.onAnswer(1)}>Ответить</button>
      <button onClick={props.onNext}>Дальше</button>
      <button onClick={props.onSkip}>Пропустить вопрос</button>
      <button onClick={props.onPause}>Пауза</button>
      <button onClick={() => props.onAutoAdvanceChange?.(false)}>Ручной режим</button>
    </div>
  ),
}))
vi.mock('./quiz-results', () => ({
  QuizResults: (
    { onRestart, scores, relevantCounts, portion, progress }: Pick<
      React.ComponentProps<typeof import('./quiz-results').QuizResults>,
      'onRestart' | 'scores' | 'relevantCounts' | 'portion' | 'progress'
    >,
  ) => (
    <>
      <button onClick={onRestart}>Пройти заново</button>
      <output data-testid="portion">{JSON.stringify(portion)}</output>
      <output data-testid="session-count">{progress?.sessionsCount}</output>
      <output data-testid="coverage">
        {JSON.stringify({
          leading: getLeadingCharacterTraits(scores, relevantCounts),
          zero: getProfileScale('SAD', scores, relevantCounts),
          unmeasured: getProfileScale('MAC', scores, relevantCounts),
        })}
      </output>
    </>
  ),
}))
vi.mock('./disclaimer-consent', () => ({ DisclaimerConsentCheckbox: () => null, DisclaimerSummary: () => null }))

function questions(prefix: string): QuizQuestionDTO[] {
  return Array.from({ length: 3 }, (_, index) => ({
    id: `${prefix}-${index}`,
    scenario: `${prefix}: вопрос ${index}`,
    scenarioEn: `${prefix}: question ${index}`,
    options: [0, 1, 2, 3].map((option) => ({ text: `Ответ ${option}`, textEn: `Answer ${option}`, scoring: {} })),
  }))
}

function mount(
  prefix = 'исходные',
  userId: string | null = null,
  locale: 'ru' | 'en' = 'ru',
  initialProgress: QuizProgress | null = null,
  bank?: { available: boolean },
) {
  return render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={locale === 'ru' ? messages : englishMessages}>
        <QuizContainer
          questions={bank ? [] : questions(prefix)}
          initialBankUnavailable={bank && !bank.available}
          isAuthenticated={!!userId}
          userId={userId}
          initialProgress={initialProgress}
        />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
}

function start() {
  fireEvent.click(screen.getByRole('button', { name: 'Начать полный тест' }))
  fireEvent.click(screen.getByRole('button', { name: 'Продолжить', exact: true }))
  fireEvent.click(screen.getByRole('button', { name: 'Пропустить настроение' }))
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  localStorage.setItem(DISCLAIMER_CONSENT_KEY, '1')
  vi.mocked(submitQuizAction).mockReset()
  vi.mocked(getRandomQuestionsAction).mockReset()
})

afterEach(cleanup)

describe('Инструкция перед полным тестом', () => {
  it('не начинает пустую порцию по старой инструкции даже с принятым согласием', () => {
    window.history.replaceState(null, '', '/test#quiz-guidance')
    try {
      mount('empty', null, 'ru', null, { available: true })
      expect(screen.getByTestId('exhausted')).toBeVisible()
      expect(readQuizDraft('full', null)).toBeNull()
      expect(getRandomQuestionsAction).not.toHaveBeenCalled()
    } finally {
      window.history.replaceState(null, '', '/')
    }
  })

  it('оставляет повтор после отказа и показывает окончание после пустой выдачи', async () => {
    vi.mocked(getRandomQuestionsAction).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([])
    mount('empty', null, 'ru', null, { available: false })
    const retry = screen.getByRole('button', { name: 'Начать полный тест' })
    fireEvent.click(retry)
    await vi.waitFor(() => expect(getRandomQuestionsAction).toHaveBeenCalledTimes(1))
    expect(retry).toBeVisible()
    fireEvent.click(retry)
    expect(await screen.findByTestId('exhausted')).toBeVisible()
    expect(readQuizDraft('full', null)).toBeNull()
  })

  it('после успешного повтора открывает инструкцию с новой порцией', async () => {
    vi.mocked(getRandomQuestionsAction).mockResolvedValueOnce(questions('after retry'))
    mount('empty', null, 'ru', null, { available: false })
    fireEvent.click(screen.getByRole('button', { name: 'Начать полный тест' }))
    expect(await screen.findByRole('heading', { name: 'Как проходить тест' })).toBeVisible()
    expect(readQuizDraft('full', null)?.questions).toEqual(questions('after retry'))
  })

  it('при повторной порции открывает настроение и оставляет кнопку инструкции', () => {
    mount('исходные', 'user-1', 'ru', {
      sessionsCount: 1,
      totalAnswered: 50,
      totalSkipped: 0,
      totalQuestions: 500,
      coveragePercent: 10,
      availableCount: 450,
      cumulativeScores: null,
      averagedScores: null,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Начать полный тест' }))
    expect(screen.queryByRole('heading', { name: 'Как проходить тест' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Инструкция' }))
    expect(screen.getByRole('heading', { name: 'Как проходить тест' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Продолжить', exact: true }))
    fireEvent.click(screen.getByRole('button', { name: 'Выбрать настроение' }))
    expect(readQuizDraft('full', 'user-1')).toMatchObject({ phase: 'quiz', mood: { valence: 2, energy: 3 } })
  })

  it.each(['ru', 'en'] as const)('%s: открывает инструкцию по прямому якорю', (locale) => {
    window.history.replaceState(null, '', '/#quiz-guidance')
    try {
      mount('исходные', null, locale)
      const currentMessages = locale === 'ru' ? messages : englishMessages
      expect(screen.getByRole('heading', { name: currentMessages.quiz.guidance.title })).toBeVisible()
      expect(readQuizDraft('full', null)).toMatchObject({ phase: 'guidance' })
    } finally {
      window.history.replaceState(null, '', '/')
    }
  })

  it('после начала показывает инструкцию и вход, после продолжения — настроение', () => {
    mount()
    fireEvent.click(screen.getByRole('button', { name: 'Начать полный тест' }))
    expect(screen.getByRole('heading', { name: 'Как проходить тест' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Войти или создать аккаунт' })).toHaveAttribute(
      'href',
      '/sign-in?callbackURL=%2Ftest%23quiz-guidance',
    )
    expect(screen.queryByRole('button', { name: 'Пропустить настроение' })).not.toBeInTheDocument()
    expect(submitQuizAction).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Продолжить', exact: true }))
    expect(screen.getByRole('button', { name: 'Пропустить настроение' })).toBeInTheDocument()
  })

  it('после входа возвращается к инструкции без гостевого напоминания', () => {
    const guest = mount()
    fireEvent.click(screen.getByRole('button', { name: 'Начать полный тест' }))
    guest.unmount()
    mount('новые вопросы', 'user-1')
    expect(screen.getByRole('heading', { name: 'Как проходить тест' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Войти или создать аккаунт' })).not.toBeInTheDocument()
    expect(submitQuizAction).not.toHaveBeenCalled()
  })
})

describe('продолжение старой редакции', () => {
  it.each(['ru', 'en'] as const)('%s: сохраняет банк 3, архивный ID и выбор после двух обновлений', (locale) => {
    const archived = { ...questions('архив')[0], id: bankV4Replacements[0].originalId }
    saveQuizDraft('full', null, {
      bankVersion: 3,
      seed: 35,
      phase: 'quiz',
      currentIndex: 0,
      questions: [archived],
      answers: [],
      skipped: [],
      mood: null,
      autoAdvance: false,
    })
    const first = mount('новые вопросы', null, locale)
    expect(screen.getByTestId('scenario')).toHaveTextContent(locale === 'ru' ? archived.scenario : archived.scenarioEn)
    first.unmount()
    const signedIn = mount('новые вопросы', 'owner', locale)
    fireEvent.click(screen.getByRole('button', { name: 'Ответить', exact: true }))
    const stored = readQuizDraft('full', 'owner')
    expect(stored).toMatchObject({
      bankVersion: 3,
      questions: [archived],
      answers: [[archived.id, expect.any(Number)]],
      currentIndex: 0,
    })
    signedIn.unmount()
    mount('несвязанные вопросы', 'owner', locale)
    expect(screen.getByTestId('scenario')).toHaveTextContent(locale === 'ru' ? archived.scenario : archived.scenarioEn)
    expect(readQuizDraft('full', 'owner')).toEqual(stored)
    expect(readQuizDraft('full', 'other')).toBeNull()
    expect(submitQuizAction).not.toHaveBeenCalled()
  })
})

describe('Восстановление полного теста', () => {
  it('после паузы скрывает ответы, сохраняет личный черновик и возобновляет его', async () => {
    const view = mount('исходные', 'user-1')
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Ручной режим' }))
    fireEvent.click(screen.getByRole('button', { name: 'Пропустить вопрос' }))
    fireEvent.click(screen.getByRole('button', { name: 'Дальше' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
    const question = screen.getByTestId('scenario').textContent
    const before = readQuizDraft('full', 'user-1')
    fireEvent.click(screen.getByRole('button', { name: 'Пауза' }))
    expect(screen.queryByTestId('selected')).not.toBeInTheDocument()
    expect(readQuizDraft('full', 'user-1')).toEqual({ ...before, paused: true })
    expect(sessionStorage.getItem('quiz_pending')).toBeNull()
    view.unmount()

    const stranger = mount('другая выборка', 'user-2')
    expect(screen.queryByRole('button', { name: 'Продолжить с вопроса 2' })).not.toBeInTheDocument()
    stranger.unmount()

    mount('другая выборка', 'user-1')
    expect(screen.queryByTestId('scenario')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить', exact: true }))
    const confirm = within(await screen.findByRole('dialog'))
    fireEvent.click(confirm.getByRole('button', { name: 'Отмена' }))
    expect(readQuizDraft('full', 'user-1')).toEqual({ ...before, paused: true })
    fireEvent.click(await screen.findByRole('button', { name: 'Продолжить с вопроса 2' }))
    expect(screen.getByTestId('scenario')).toHaveTextContent(question!)
    expect(screen.getByTestId('selected')).toHaveTextContent('1')
    expect(readQuizDraft('full', 'user-1')).toEqual({ ...before, paused: false })
  })

  it('при отказе хранилища сообщает о временной паузе и позволяет продолжить', () => {
    mount()
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
    const writes = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Пауза' }))
      expect(screen.getByText('Продолжить можно только пока эта страница открыта.')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Продолжить с вопроса 1' }))
      expect(screen.getByTestId('selected')).toHaveTextContent('1')
    } finally {
      writes.mockRestore()
    }
  })

  it('передаёт гостевую паузу вошедшему аккаунту, сброс удаляет только черновик', async () => {
    const guest = mount()
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Пауза' }))
    const draft = readQuizDraft('full', null)!
    guest.unmount()
    mount('другая выборка', 'user-1')
    expect(readQuizDraft('full', 'user-1')).toEqual(draft)
    expect(readQuizDraft('full', null)).toBeNull()
    const pending = {
      completed: true as const,
      mode: 'full' as const,
      userId: 'user-1',
      seed: draft.seed,
      answers: [{ questionId: 'example-1', selectedOption: 0 }],
      skipped: [],
      mood: null,
    }
    savePendingQuiz(pending)
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить', exact: true }))
    const confirm = within(await screen.findByRole('dialog'))
    fireEvent.click(confirm.getByRole('button', { name: 'Удалить черновик' }))
    expect(readQuizDraft('full', 'user-1')).toBeNull()
    expect(readPendingQuiz('user-1')).toEqual(pending)
    expect(submitQuizAction).not.toHaveBeenCalled()
  })

  it.each([null, 'user-1'])('переживает закрытие вкладки у %s и сохраняет исходную выборку', (userId) => {
    const view = mount('исходные', userId)
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
    fireEvent.click(screen.getByRole('button', { name: 'Дальше' }))
    fireEvent.click(screen.getByRole('button', { name: 'Пропустить вопрос' }))
    fireEvent.click(screen.getByRole('button', { name: 'Дальше' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
    const lastScenario = screen.getByTestId('scenario').textContent
    view.unmount()
    sessionStorage.clear()

    mount('новая серверная выборка', userId)
    expect(screen.getByTestId('scenario')).toHaveTextContent(lastScenario!)
    expect(screen.getByTestId('selected')).toHaveTextContent('1')
    expect(screen.getByTestId('progress')).toHaveTextContent('2:2')
    expect(submitQuizAction).not.toHaveBeenCalled()
  })

  it('сохраняет ответ синхронно до автоперехода и восстанавливает его после входа', () => {
    const view = mount()
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
    const scenario = screen.getByTestId('scenario').textContent
    view.unmount()
    mount('новые вопросы после входа', 'user-1')
    expect(screen.getByTestId('scenario')).toHaveTextContent(scenario!)
    expect(screen.getByTestId('selected')).toHaveTextContent('1')
    expect(submitQuizAction).not.toHaveBeenCalled()
  })

  it('не восстанавливает личный черновик другого аккаунта', () => {
    const view = mount('личные вопросы', 'user-1')
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
    view.unmount()
    mount('другие вопросы', 'user-2')
    expect(screen.queryByTestId('scenario')).not.toBeInTheDocument()
  })

  it('после завершения и нового старта не возвращает старый черновик', async () => {
    const view = mount()
    start()
    for (let index = 0; index < 3; index++) {
      fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
      fireEvent.click(screen.getByRole('button', { name: 'Дальше' }))
    }
    fireEvent.click(await screen.findByRole('button', { name: 'Пройти заново' }))
    expect(readQuizDraft('full', null)).toMatchObject({ questions: questions('исходные'), phase: 'mood' })
    expect(getRandomQuestionsAction).not.toHaveBeenCalled()
    view.unmount()
    mount('новый тест')
    expect(screen.queryByTestId('scenario')).not.toBeInTheDocument()
  })
})

describe('Очередь отправки полного теста', () => {
  const savedResult = {
    data: {
      scores: { normalized: { PAR: 65 }, confidence: { PAR: 'high' }, relevantCounts: { PAR: 3 } },
      averagedScores: null,
      newAchievements: [],
      rankInfo: null,
    },
  } as Awaited<ReturnType<typeof submitQuizAction>>

  function prepareLastQuestion(answered: number, skipped: number) {
    const portion = Array.from({ length: 50 }, (_, index) => ({
      ...questions('пример')[0]!,
      id: `example-${index}`,
    }))
    const answers: [string, number][] = portion.slice(0, answered).map(({ id }) => [id, 0])
    const skippedIds = portion.slice(answered, answered + skipped).map(({ id }) => id)
    saveQuizDraft('full', 'user-1', {
      bankVersion: 3,
      phase: 'quiz',
      seed: 420,
      currentIndex: 49,
      questions: portion,
      answers,
      skipped: skippedIds,
      mood: null,
    })
    return { portion, answers, skippedIds }
  }

  it.each(['ru', 'en'] as const)('проверяет незаполненные вопросы перед отправкой (%s)', async (locale) => {
    const { portion, answers, skippedIds } = prepareLastQuestion(1, 2)
    vi.mocked(submitQuizAction).mockResolvedValue(savedResult)
    mount('другая выборка', 'user-1', locale)
    const next = screen.getByRole('button', { name: 'Дальше' })
    fireEvent.click(next)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(submitQuizAction).not.toHaveBeenCalled()
    expect(sessionStorage.getItem('quiz_pending')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: locale === 'ru' ? 'Отмена' : 'Cancel', exact: true }))
    expect(readQuizDraft('full', 'user-1')).toMatchObject({ answers, skipped: skippedIds, currentIndex: 49 })

    fireEvent.click(next)
    const confirm = screen.getByRole('button', {
      name: locale === 'ru' ? 'Завершить с пропусками' : 'Finish with skips',
    })
    fireEvent.click(confirm)
    fireEvent.click(confirm)
    await screen.findByRole('button', { name: 'Пройти заново' })
    expect(submitQuizAction).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      answers: [{ questionId: answers[0]![0], selectedOption: 0 }],
      skipped: expect.arrayContaining(portion.slice(1).map(({ id }) => id)),
    }))
    expect(vi.mocked(submitQuizAction).mock.calls[0]?.[0].skipped).toHaveLength(49)
  })

  it('при нуле ответов предлагает вернуться к первому вопросу и сохраняет черновик', () => {
    const { skippedIds } = prepareLastQuestion(0, 50)
    mount('другая выборка', 'user-1')
    fireEvent.click(screen.getByRole('button', { name: 'Дальше' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Завершить с пропусками' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Вернуться к первому вопросу' }))
    expect(readQuizDraft('full', 'user-1')).toMatchObject({ answers: [], skipped: skippedIds, currentIndex: 0 })
    expect(submitQuizAction).not.toHaveBeenCalled()
  })

  it.each([0, 1])('быстро сохраняет заполненную порцию с числом пропусков %s', async (skips) => {
    const { skippedIds } = prepareLastQuestion(50 - skips, skips)
    vi.mocked(submitQuizAction).mockResolvedValue(savedResult)
    mount('другая выборка', 'user-1')
    const next = screen.getByRole('button', { name: 'Дальше' })
    fireEvent.click(next)
    fireEvent.click(next)
    await screen.findByRole('button', { name: 'Пройти заново' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(submitQuizAction).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ skipped: skippedIds }))
  })

  function finishAsGuest() {
    const view = mount()
    start()
    for (let index = 0; index < 3; index++) {
      fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
      fireEvent.click(screen.getByRole('button', { name: 'Дальше' }))
    }
    view.unmount()
  }

  it('возвращает гостя к завершённым результатам после отмены входа или перезагрузки', async () => {
    finishAsGuest()
    mount('новая выборка')
    expect(await screen.findByRole('button', { name: 'Пройти заново' })).toBeInTheDocument()
    expect(submitQuizAction).not.toHaveBeenCalled()
  })

  it('после F5 сохраняет профиль при сбое загрузки и меняет порцию только после успеха', async () => {
    finishAsGuest()
    const pending = readPendingQuiz(null)
    vi.mocked(getRandomQuestionsAction)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(questions('загруженная выборка'))
    mount('подменённая выборка')
    fireEvent.click(screen.getByRole('button', { name: 'Пройти заново' }))
    await screen.findByRole('button', { name: 'Пройти заново' })
    expect(readPendingQuiz(null)).toEqual(pending)
    fireEvent.click(screen.getByRole('button', { name: 'Пройти заново' }))
    await screen.findByRole('button', { name: 'Пройти заново' })
    expect(readPendingQuiz(null)).toEqual(pending)
    fireEvent.click(screen.getByRole('button', { name: 'Пройти заново' }))
    await screen.findByRole('button', { name: 'Пропустить настроение' })
    expect(sessionStorage.getItem('quiz_pending')).toBeNull()
    expect(readQuizDraft('full', null)?.questions).toEqual(questions('загруженная выборка'))
  })

  it('после подтверждения восстанавливает черновик другой порции', async () => {
    finishAsGuest()
    const draft = {
      bankVersion: 3,
      phase: 'quiz' as const,
      seed: 7,
      currentIndex: 1,
      questions: questions('независимая выборка'),
      answers: [['независимая выборка-0', 0]] as [string, number][],
      skipped: [],
      mood: null,
    }
    saveQuizDraft('full', null, draft)
    vi.mocked(getRandomQuestionsAction).mockResolvedValue(questions('загруженная выборка'))
    mount()
    fireEvent.click(screen.getByRole('button', { name: 'Пройти заново' }))
    await screen.findByTestId('scenario')
    expect(sessionStorage.getItem('quiz_pending')).toBeNull()
    expect(readQuizDraft('full', null)).toEqual(draft)
  })

  it.each(['ru', 'en'] as const)('восстанавливает измеренный ноль и интервал по исходным ответам (%s)', (locale) => {
    const scores = { PAR: 50, SAD: 0, MAC: 0 }
    const relevantCounts = { PAR: 8, SAD: 3, MAC: 0 }
    savePendingQuiz({
      completed: true,
      mode: 'full',
      seed: 42,
      answers: Array.from({ length: 8 }, (_, index) => ({ questionId: `original-${index}`, selectedOption: 0 })),
      skipped: ['passed-1', 'passed-2'],
      mood: null,
      locale,
      previewScores: scores,
      previewRelevantCounts: relevantCounts,
    })
    mount('другая выборка', null, locale)
    expect(JSON.parse(screen.getByTestId('portion').textContent!)).toEqual({
      answered: 8,
      skipped: 2,
      saveStatus: 'inTab',
    })
    expect(JSON.parse(screen.getByTestId('coverage').textContent!)).toEqual({
      leading: getLeadingCharacterTraits(scores, relevantCounts),
      zero: expect.objectContaining({ score: 0, answered: 3 }),
      unmeasured: expect.objectContaining({ score: null, answered: 0 }),
    })
    expect(submitQuizAction).not.toHaveBeenCalled()
  })

  it('после регистрации сохраняет гостевые ответы и показывает результаты', async () => {
    finishAsGuest()
    const pending = readPendingQuiz(null)!
    vi.mocked(submitQuizAction).mockResolvedValue({
      data: {
        ...savedResult.data!,
        progress: { totalAnswered: 8, totalQuestions: 20, coveragePercent: 40, availableCount: 12, sessionsCount: 2 },
      },
    })
    mount('новая выборка', 'new-user')
    expect(screen.getByText('Сохраняем', { exact: true })).toBeVisible()
    expect(await screen.findByRole('button', { name: 'Пройти заново' })).toBeInTheDocument()
    expect(JSON.parse(screen.getByTestId('portion').textContent!)).toHaveProperty('saveStatus', 'saved')
    expect(screen.getByTestId('session-count')).toHaveTextContent('2')
    expect(submitQuizAction).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      seed: pending.seed,
      answers: pending.answers,
    }))
    expect(sessionStorage.getItem('quiz_pending')).toBeNull()
  })

  it('при ошибке сохранения остаётся на результатах и закрепляет очередь за вошедшим аккаунтом', async () => {
    finishAsGuest()
    const pending = readPendingQuiz(null)!
    vi.mocked(submitQuizAction).mockRejectedValue(new Error('offline'))
    const view = mount('новые вопросы', 'user-1')
    expect(await screen.findByRole('button', { name: 'Пройти заново' })).toBeInTheDocument()
    expect(JSON.parse(screen.getByTestId('portion').textContent!)).toHaveProperty('saveStatus', 'failed')
    expect(readPendingQuiz('user-1')).toEqual({ ...pending, userId: 'user-1' })
    view.unmount()
    mount('чужие вопросы', 'user-2')
    expect(screen.queryByRole('button', { name: 'Пройти заново' })).not.toBeInTheDocument()
    expect(submitQuizAction).toHaveBeenCalledOnce()
  })

  it('после сохранения не очищает очередь новой порции', async () => {
    finishAsGuest()
    const pending = readPendingQuiz(null)!
    vi.mocked(submitQuizAction).mockResolvedValue(savedResult)
    mount('новая выборка', 'user-1')
    const replacement = { ...pending, seed: pending.seed + 1, userId: 'user-1' }
    savePendingQuiz(replacement)
    await screen.findByRole('button', { name: 'Пройти заново' })
    expect(readPendingQuiz('user-1')).toEqual(replacement)
  })

  it('завершённый гостевой результат не вытесняется личным незавершённым тестом', async () => {
    const personal = mount('личная выборка', 'user-1')
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
    personal.unmount()
    const draft = readQuizDraft('full', 'user-1')!
    saveQuizDraft('full', 'user-1', { ...draft, seed: 7 })
    finishAsGuest()
    vi.mocked(submitQuizAction).mockRejectedValue(new Error('offline'))
    mount('новые вопросы', 'user-1')
    expect(await screen.findByRole('button', { name: 'Пройти заново' })).toBeInTheDocument()
    expect(submitQuizAction).toHaveBeenCalledOnce()
    expect(readQuizDraft('full', 'user-1')?.seed).toBe(7)
    const pending = readPendingQuiz('user-1')!
    vi.mocked(submitQuizAction).mockResolvedValue(savedResult)
    fireEvent.click(screen.getByRole('button', { name: messages.quiz.container.retry }))
    await screen.findByRole('button', { name: 'Пройти заново' })
    expect(submitQuizAction).toHaveBeenLastCalledWith(expect.objectContaining({
      seed: pending.seed,
      answers: pending.answers,
    }))
    expect(sessionStorage.getItem('quiz_pending')).toBeNull()
    expect(readQuizDraft('full', 'user-1')?.seed).toBe(7)
  })

  it('гостевая очередь экспресса не блокирует незавершённый полный тест', () => {
    const view = mount()
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
    const scenario = screen.getByTestId('scenario').textContent
    view.unmount()
    sessionStorage.setItem(
      'quiz_pending',
      JSON.stringify({
        completed: true,
        mode: 'express',
        seed: 42,
        answers: [{ questionId: 'express-1', selectedOption: 0 }],
      }),
    )
    mount('новые вопросы')
    expect(screen.getByTestId('scenario')).toHaveTextContent(scenario!)
    expect(submitQuizAction).not.toHaveBeenCalled()
  })

  it('старую незавершённую очередь не отправляет автоматически', () => {
    sessionStorage.setItem(
      'quiz_pending',
      JSON.stringify({ seed: 42, answers: [{ questionId: 'q1', selectedOption: 0 }] }),
    )
    mount('вопросы', 'user-1')
    expect(submitQuizAction).not.toHaveBeenCalled()
  })

  it('при сетевой ошибке сохраняет завершённую очередь для следующего входа', async () => {
    const pending = {
      completed: true,
      seed: 42,
      answers: [{ questionId: 'q1', selectedOption: 0 }],
      skipped: [],
      mood: null,
    }
    sessionStorage.setItem('quiz_pending', JSON.stringify(pending))
    vi.mocked(submitQuizAction).mockRejectedValue(new Error('offline'))
    const first = mount('вопросы', 'user-1')
    expect(await screen.findByRole('button', { name: 'Начать полный тест' })).toBeInTheDocument()
    expect(submitQuizAction).toHaveBeenCalledOnce()
    expect(readPendingQuiz('user-1')).toEqual(
      expect.objectContaining({ ...pending, userId: 'user-1' }),
    )
    expect(submitQuizAction).toHaveBeenCalledWith(expect.objectContaining({ bankVersion: 3, ownerId: 'user-1' }))
    first.unmount()
    mount('вопросы', 'user-1')
    const retry = await screen.findByRole('button', { name: 'Повторить отправку' })
    vi.mocked(submitQuizAction).mockResolvedValue(savedResult)
    fireEvent.click(retry)
    await screen.findByRole('button', { name: 'Пройти заново' })
    expect(readPendingQuiz('user-1')).toBeNull()
  })
})
