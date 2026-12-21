'use client'

import { toaster } from '@/app/_components/ui/toaster'
import { Button, Container, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { QuizProgress, QuizQuestionDTO } from '../_actions/quiz.action'
import { acknowledgeScoringNoticeAction, getRandomQuestionsAction, submitQuizAction } from '../_actions/quiz.action'
import { ACHIEVEMENTS_MAP } from '../_data/achievements'
import { DISCLAIMER_CONSENT_KEY } from '../_data/disclaimer'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { QUESTION_BANK_VERSION } from '../_data/question-bank-version'
import { collectEvidence, type Evidence } from '../_lib/answer-evidence'
import { computeClientRelevantCounts, computeClientScores } from '../_lib/client-scoring'
import { getLeadingCharacterTraits } from '../_lib/profile-sections'
import {
  clearQuizDraft,
  hasInvalidQuizDraft,
  type QuizDraft,
  readQuizDraft,
  restoreQuizDraft,
  saveQuizDraft,
} from '../_lib/quiz-draft'
import {
  clearLegacyExpressResult,
  clearPendingQuiz,
  type PendingQuiz,
  readPendingQuiz,
  savePendingQuiz,
} from '../_lib/quiz-pending'
import type { ReportMethodology } from '../_lib/result-report'
import type { ScaleConfidence } from '../_lib/scoring-core'
import { shuffleWithSeed } from '../_lib/seeded-shuffle'
import type { MoodValue } from './mood-check-in'
import { MoodCheckIn } from './mood-check-in'
import { QuizGuidance } from './quiz-guidance'
import { QuizIntro } from './quiz-intro'
import { QuizPausedPortion } from './quiz-paused-portion'
import { QuizPortionReview } from './quiz-portion-review'
import { QuizPortionSummary } from './quiz-portion-summary'
import { QuizProgressBar } from './quiz-progress-bar'
import { QuizQuestionCard } from './quiz-question-card'
import { QuizResults } from './quiz-results'

type QuizState = 'intro' | 'guidance' | 'mood' | 'quiz' | 'paused' | 'submitting' | 'results' | 'loading_more'

interface QuizContainerProps {
  questions: QuizQuestionDTO[]
  initialBankUnavailable?: boolean
  isAuthenticated: boolean
  userId?: string | null
  initialProgress: QuizProgress | null
  /** Дисклеймер уже принят (из БД) */
  initialDisclaimerAccepted?: boolean
}

export function QuizContainer({
  questions,
  initialBankUnavailable = false,
  isAuthenticated,
  userId = null,
  initialProgress,
  initialDisclaimerAccepted,
}: QuizContainerProps) {
  const t = useTranslations('quiz')
  const tc = useTranslations('quiz.container')
  const locale = useLocale()
  const positionId = useId()
  const isRu = locale === 'ru'
  /** Локаль прохождения для сохранения в сессию (5.9.5, нормы ru/en) */
  const sessionLocale = isRu ? ('ru' as const) : ('en' as const)

  const [state, setState] = useState<QuizState>('intro')
  const [seed, setSeed] = useState(0)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [autoAdvance, setAutoAdvance] = useState(true)
  const [isPauseTemporary, setIsPauseTemporary] = useState(false)
  const [answers, setAnswers] = useState<Map<string, number>>(new Map())
  /** Пропущенные вопросы (видел и осознанно пропустил) */
  const [skipped, setSkipped] = useState<Set<string>>(new Set())
  /** Mood check-in перед сессией (этап 5.9.2), null если пропущен */
  const [mood, setMood] = useState<MoodValue | null>(null)
  /** Показано ли мягкое напоминание о пропусках */
  const [skipReminderShown, setSkipReminderShown] = useState(false)
  const [showPortionReview, setShowPortionReview] = useState(false)
  const [canRepeatPortion, setCanRepeatPortion] = useState(false)
  const finishedSeed = useRef<number | null>(null)
  const [scores, setScores] = useState<Record<PersonalityTypeCode, number> | null>(null)
  /** Достоверность шкал (от сервера) */
  const [confidence, setConfidence] = useState<Record<PersonalityTypeCode, ScaleConfidence> | null>(null)
  /** Число отвеченных релевантных вопросов по шкалам (от сервера) — вход ipsative-интервалов (5.6) */
  const [evidence, setEvidence] = useState<Evidence>([])
  const [relevantCounts, setRelevantCounts] = useState<Partial<Record<PersonalityTypeCode, number>> | null>(null)
  const [averagedScores, setAveragedScores] = useState<Record<PersonalityTypeCode, number> | null>(
    initialProgress?.averagedScores ?? null,
  )
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [reportMethodology, setReportMethodology] = useState<ReportMethodology>()
  const [newAchievements, setNewAchievements] = useState<string[]>([])
  const [rankInfo, setRankInfo] = useState<{ rankCode: string; xp: number } | null>(null)
  /** Вошла ли последняя сессия в XP (5.9.3: XP-гранула — сутки); undefined до первого сабмита */
  const [xpCountedToday, setXpCountedToday] = useState<boolean | undefined>(undefined)
  /** Прогресс (обновляется после каждого сабмита) */
  const [progress, setProgress] = useState<QuizProgress | null>(initialProgress)
  /** Текущие вопросы (могут подгружаться при «продолжить») */
  const [currentQuestions, setCurrentQuestions] = useState<QuizQuestionDTO[]>(questions)
  const bankVersion = useRef<QuizDraft['bankVersion']>(QUESTION_BANK_VERSION)
  const [invalidDraft, setInvalidDraft] = useState(false)
  const [bankUnavailable, setBankUnavailable] = useState(initialBankUnavailable)

  const persistDraft = useCallback((changes: Partial<QuizDraft> = {}) => {
    return saveQuizDraft('full', userId, {
      bankVersion: bankVersion.current,
      seed,
      phase: state === 'guidance' ? 'guidance' : state === 'mood' ? 'mood' : 'quiz',
      questions: currentQuestions,
      currentIndex,
      autoAdvance,
      answers: Array.from(answers),
      skipped: Array.from(skipped),
      mood,
      ...changes,
    })
  }, [userId, seed, state, currentQuestions, currentIndex, autoAdvance, answers, skipped, mood])

  const applyDraft = useCallback((draft: QuizDraft) => {
    bankVersion.current = draft.bankVersion
    setCurrentQuestions(draft.questions)
    setSeed(draft.seed)
    setCurrentIndex(draft.currentIndex)
    setAutoAdvance(draft.autoAdvance ?? true)
    setAnswers(new Map(draft.answers))
    setSkipped(new Set(draft.skipped))
    setMood(draft.mood)
    setIsPauseTemporary(false)
    setState(draft.paused ? 'paused' : draft.phase)
  }, [])

  // Перемешанные вопросы (с id)
  const shuffledQuestions = useMemo(() => {
    if (seed === 0) {
      return []
    }
    return shuffleWithSeed(currentQuestions, seed)
  }, [seed, currentQuestions])

  // Перемешанные варианты ответа для текущего вопроса
  const currentQuestion = shuffledQuestions[currentIndex]
  const shuffledOptions = useMemo(() => {
    if (!currentQuestion) {
      return []
    }
    const opts = currentQuestion.options.map((opt, i) => ({
      text: isRu ? opt.text : opt.textEn,
      originalIndex: i,
    }))
    // Используем seed + hash от id для стабильного порядка
    const idHash = currentQuestion.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
    return shuffleWithSeed(opts, seed + idHash)
  }, [currentQuestion, seed, isRu])

  // Показать toast для каждого нового достижения
  const showAchievementToasts = useCallback(
    (codes: string[]) => {
      for (const code of codes) {
        const def = ACHIEVEMENTS_MAP.get(code)
        if (def) {
          toaster.success({
            title: `${def.icon} ${isRu ? def.label : def.labelEn}`,
            description: `+${def.xpReward} XP`,
          })
        }
      }
    },
    [isRu],
  )

  const pendingSubmission = useRef<PendingQuiz | null>(null)
  const [savedSessionId, setSavedSessionId] = useState<string | null>(null)
  const submitPending = useCallback(async (pending: PendingQuiz, failureState: 'intro' | 'results') => {
    setSavedSessionId(null)
    pendingSubmission.current = pending
    setState('submitting')
    try {
      const { data, error } = await submitQuizAction({
        seed: pending.seed,
        mode: pending.mode,
        bankVersion: pending.bankVersion ?? 3,
        ownerId: pending.userId ?? undefined,
        answers: pending.answers,
        skipped: pending.skipped,
        moodValence: pending.mood?.valence,
        moodEnergy: pending.mood?.energy,
        locale: pending.locale,
      })
      if (error || !data) {
        setSubmitError(error ?? 'network_error')
        setState(failureState)
        return
      }

      clearPendingQuiz(pending.mode, pending.seed, pending.userId ?? null)
      if (pending.mode === 'express') { clearLegacyExpressResult(pending.seed) }
      if (readQuizDraft(pending.mode, pending.userId ?? null)?.seed === pending.seed) {
        clearQuizDraft(pending.mode, pending.userId ?? null)
      }
      pendingSubmission.current = null
      setSavedSessionId(data.sessionId)
      setScores(data.scores.normalized)
      setReportMethodology(data.reportMethodology)
      setConfidence(data.scores.confidence)
      setRelevantCounts(data.scores.relevantCounts)
      setAveragedScores(data.averagedScores)
      setNewAchievements(data.newAchievements)
      setRankInfo(data.rankInfo)
      setXpCountedToday(data.xpCountedToday)
      const nextProgress = data.progress
      if (nextProgress) {
        setProgress((prev) => ({
          ...nextProgress,
          scoringNotice: prev?.scoringNotice,
          reportMethodology: prev?.reportMethodology,
          totalSkipped: nextProgress.totalSkipped ?? prev?.totalSkipped ?? 0,
          cumulativeScores: prev?.cumulativeScores ?? null,
          averagedScores: data.averagedScores,
        }))
      }
      showAchievementToasts(data.newAchievements)
      setSubmitError(null)
      setState('results')
    } catch {
      setSubmitError('network_error')
      setState(failureState)
    }
  }, [showAchievementToasts])

  const handleStart = useCallback((
    startingQuestions = questions,
    confirmedRepeat = false,
    version: QuizDraft['bankVersion'] = QUESTION_BANK_VERSION,
  ) => {
    if (startingQuestions.length === 0) { return }
    bankVersion.current = version
    const clockSeed = Date.now() % 2_000_000_000 || 1
    const newSeed = clockSeed === seed ? clockSeed + 1 : clockSeed
    const returning = confirmedRepeat || (progress?.sessionsCount ?? 0) > 0
    const phase = returning && window.location.hash !== '#quiz-guidance' ? 'mood' : 'guidance'
    persistDraft({
      questions: startingQuestions,
      seed: newSeed,
      phase,
      currentIndex: 0,
      autoAdvance: true,
      answers: [],
      skipped: [],
      mood: null,
    })
    setCurrentQuestions(startingQuestions)
    setSeed(newSeed)
    setCurrentIndex(0)
    setAutoAdvance(true)
    setAnswers(new Map())
    setSkipped(new Set())
    setMood(null)
    setSkipReminderShown(false)
    setCanRepeatPortion(false)
    setScores(null)
    setConfidence(null)
    setEvidence([])
    setRelevantCounts(null)
    setSubmitError(null)
    setNewAchievements([])
    setRankInfo(null)
    setXpCountedToday(undefined)
    setState(phase)
  }, [questions, persistDraft, progress?.sessionsCount, seed])

  // Проверяем pending данные из sessionStorage при маунте
  const hasProcessedPending = useRef(false)
  useEffect(() => {
    if (hasProcessedPending.current) {
      return
    }
    hasProcessedPending.current = true

    const stored = readPendingQuiz(userId)
    const pending = isAuthenticated || (stored?.mode === 'full' && stored.previewScores) ? stored : null
    const draft = pending ? null : restoreQuizDraft('full', userId)
    if (draft) {
      // Синхронизация с браузерным хранилищем после гидратации, не чтение в рендере.
      // oxlint-disable-next-line react/set-state-in-effect -- восстановление внешнего состояния
      applyDraft(draft)
      return
    }

    if (!pending) {
      if (hasInvalidQuizDraft('full', userId)) {
        // oxlint-disable-next-line react/set-state-in-effect -- чтение сохранённого черновика после гидратации
        setInvalidDraft(true)
        return
      }
      if (!initialBankUnavailable && questions.length > 0 && window.location.hash === '#quiz-guidance') {
        let accepted = !!initialDisclaimerAccepted
        try {
          accepted ||= localStorage.getItem(DISCLAIMER_CONSENT_KEY) === '1'
        } catch { /* при недоступном хранилище действует серверное согласие */ }
        if (accepted) { handleStart() }
      }
      return
    }
    const pendingMode = pending.mode
    if (!isAuthenticated && (pendingMode !== 'full' || !pending.previewScores)) { return }

    // Восстанавливаем и сам результат, и исходные ответы для ручного повтора при сбое сети.
    bankVersion.current = pending.bankVersion ?? 3
    setReportMethodology({ bankVersion: bankVersion.current, scoringVersion: 2, calculatedAt: pending.calculatedAt })
    setSeed(pending.seed)
    setAnswers(new Map(pending.answers.map((answer) => [answer.questionId, answer.selectedOption])))
    setSkipped(new Set(pending.skipped))
    setMood(pending.mood)
    if (pending.previewScores) { setScores(pending.previewScores as Record<PersonalityTypeCode, number>) }
    setEvidence(pending.previewEvidence ?? [])
    setRelevantCounts(pending.previewRelevantCounts ?? null)
    if (!isAuthenticated) {
      setState('results')
      return
    }
    // После первого входа очередь принадлежит этому аккаунту, даже если отправка не удалась.
    const ownedPending = { ...pending, userId }
    savePendingQuiz(ownedPending)
    void submitPending(ownedPending, pending.previewScores ? 'results' : 'intro')
  }, [
    isAuthenticated,
    userId,
    submitPending,
    applyDraft,
    initialBankUnavailable,
    questions.length,
    initialDisclaimerAccepted,
    handleStart,
  ])

  // Mood check-in завершён (выбор или пропуск) — переходим к вопросам
  const handleMoodDone = useCallback((value: MoodValue | null) => {
    persistDraft({ phase: 'quiz', mood: value })
    setMood(value)
    setState('quiz')
  }, [persistDraft])

  // Ответ на вопрос
  const handleAnswer = useCallback(
    (originalOptionIndex: number) => {
      if (!currentQuestion) {
        return
      }
      const next = new Map(answers)
      next.set(currentQuestion.id, originalOptionIndex)
      const nextSkipped = new Set(skipped)
      nextSkipped.delete(currentQuestion.id)
      persistDraft({ answers: Array.from(next), skipped: Array.from(nextSkipped) })
      setAnswers(next)
      setSkipped(nextSkipped)
    },
    [currentQuestion, answers, skipped, persistDraft],
  )

  // Пропуск вопроса (убрать ответ если был, добавить в skipped)
  const handleSkip = useCallback(() => {
    if (!currentQuestion) {
      return
    }
    const nextAnswers = new Map(answers)
    nextAnswers.delete(currentQuestion.id)
    const nextSkipped = new Set(skipped)
    nextSkipped.add(currentQuestion.id)
    persistDraft({ answers: Array.from(nextAnswers), skipped: Array.from(nextSkipped) })
    setAnswers(nextAnswers)
    setSkipped(nextSkipped)
    // Мягкое напоминание при > 30% пропусков (один раз)
    const seen = currentIndex + 1
    if (!skipReminderShown && seen >= 10 && nextSkipped.size / seen > 0.3) {
      setSkipReminderShown(true)
      toaster.info({
        title: tc('skipReminderTitle'),
        description: tc('skipReminderText'),
      })
    }
  }, [currentQuestion, answers, persistDraft, skipped, currentIndex, skipReminderShown, tc])

  const handleChangeIndex = useCallback((index: number) => {
    persistDraft({ currentIndex: index })
    setCurrentIndex(index)
  }, [persistDraft])

  const handleAutoAdvanceChange = useCallback((enabled: boolean) => {
    persistDraft({ autoAdvance: enabled })
    setAutoAdvance(enabled)
  }, [persistDraft])

  const handlePause = useCallback(() => {
    const saved = persistDraft({ phase: 'quiz', paused: true })
    setIsPauseTemporary(!saved)
    setState('paused')
  }, [persistDraft])

  const handleResume = useCallback(() => {
    persistDraft({ phase: 'quiz', paused: false })
    setState('quiz')
  }, [persistDraft])

  // Client-side предварительный подсчёт баллов (общий хелпер, авторитет — сервер)
  const calculateClientScores = useCallback(
    (answerMap: Map<string, number>): Record<PersonalityTypeCode, number> =>
      computeClientScores(answerMap, currentQuestions),
    [currentQuestions],
  )

  // Завершить тест
  const handleFinish = useCallback(async (completedSkipped: string[]) => {
    if (answers.size === 0 || finishedSeed.current === seed) { return }
    finishedSeed.current = seed
    setCanRepeatPortion(true)
    setShowPortionReview(false)
    setSkipped(new Set(completedSkipped))
    const answersArray = Array.from(answers.entries()).map(([questionId, selectedOption]) => ({
      questionId,
      selectedOption,
    }))

    const clientScores = calculateClientScores(answers)
    const clientRelevantCounts = computeClientRelevantCounts(answers, currentQuestions)
    setRelevantCounts(clientRelevantCounts)
    const examples = collectEvidence(
      currentQuestions,
      answers,
      getLeadingCharacterTraits(clientScores, clientRelevantCounts).leaders.map((l) => l.code),
    )
    setEvidence(examples)
    // Очередь отправки создаётся только при явном завершении, отдельно от черновика.
    const calculatedAt = new Date().toISOString()
    const completed: PendingQuiz = {
      completed: true,
      userId,
      mode: 'full',
      bankVersion: bankVersion.current,
      calculatedAt,
      seed,
      answers: answersArray,
      skipped: completedSkipped,
      mood,
      locale: sessionLocale,
      previewEvidence: examples,
      previewScores: clientScores,
      previewRelevantCounts: clientRelevantCounts,
    }
    savePendingQuiz(completed)
    setReportMethodology({
      bankVersion: bankVersion.current,
      scoringVersion: 2,
      calculatedAt,
    })
    setScores(clientScores)

    if (isAuthenticated) {
      await submitPending(completed, 'results')
    } else {
      // Гость: показываем client-side результаты, сохраняем ответы для автосабмита после логина
      clearQuizDraft('full', userId)
      setState('results')
    }
  }, [
    answers,
    isAuthenticated,
    seed,
    calculateClientScores,
    currentQuestions,
    mood,
    sessionLocale,
    submitPending,
    userId,
  ])

  const unresolvedQuestions = useMemo(
    () => shuffledQuestions.filter(({ id }) => !answers.has(id) && !skipped.has(id)),
    [shuffledQuestions, answers, skipped],
  )

  const handleNext = useCallback(() => {
    if (currentIndex < shuffledQuestions.length - 1) {
      handleChangeIndex(currentIndex + 1)
    } else if (answers.size === 0 || unresolvedQuestions.length > 0) {
      setShowPortionReview(true)
    } else {
      void handleFinish([...skipped])
    }
  }, [
    currentIndex,
    shuffledQuestions.length,
    handleChangeIndex,
    answers.size,
    unresolvedQuestions.length,
    handleFinish,
    skipped,
  ])

  // Продолжить (загрузить новые вопросы и начать следующую порцию)
  const handleContinue = useCallback(async () => {
    setState('loading_more')
    try {
      const newQuestions = await getRandomQuestionsAction(50)
      if (newQuestions.length === 0) {
        toaster.info({
          title: tc('allDoneTitle'),
          description: tc('allDoneText'),
        })
        setState('results')
        return
      }
      setCurrentQuestions(newQuestions)
      bankVersion.current = QUESTION_BANK_VERSION
      const newSeed = Date.now() % 2_000_000_000 || 1
      persistDraft({
        questions: newQuestions,
        seed: newSeed,
        phase: 'mood',
        currentIndex: 0,
        autoAdvance: true,
        answers: [],
        skipped: [],
        mood: null,
      })
      setSeed(newSeed)
      setCurrentIndex(0)
      setAutoAdvance(true)
      setAnswers(new Map())
      setSkipped(new Set())
      setMood(null)
      setSkipReminderShown(false)
      setScores(null)
      setConfidence(null)
      setEvidence([])
      setRelevantCounts(null)
      setSubmitError(null)
      setNewAchievements([])
      setRankInfo(null)
      setXpCountedToday(undefined)
      setState('mood')
    } catch {
      toaster.error({
        title: tc('loadErrorTitle'),
        description: tc('loadErrorText'),
      })
      setState('results')
    }
  }, [tc, persistDraft])

  const handleReturnToIntro = useCallback((preservePending = false) => {
    if (readQuizDraft('full', userId)?.seed === seed) { clearQuizDraft('full', userId) }
    if (!preservePending) { clearPendingQuiz('full', seed, userId) }
    setState('intro')
    setCurrentQuestions(progress?.availableCount === 0 ? [] : questions)
    bankVersion.current = QUESTION_BANK_VERSION
    setCurrentIndex(0)
    setAnswers(new Map())
    setSkipped(new Set())
    setMood(null)
    setSkipReminderShown(false)
    setCanRepeatPortion(false)
    setScores(null)
    setConfidence(null)
    setEvidence([])
    setRelevantCounts(null)
    setAveragedScores(null)
    setSubmitError(null)
    setNewAchievements([])
    setRankInfo(null)
    setXpCountedToday(undefined)
  }, [progress?.availableCount, questions, seed, userId])

  const handleRestartAttempt = useCallback(async () => {
    try {
      const newQuestions = canRepeatPortion ? currentQuestions : await getRandomQuestionsAction(50)
      if (newQuestions.length === 0) {
        toaster.info({ title: tc('allDoneTitle'), description: tc('allDoneText') })
        return
      }

      const otherDraft = readQuizDraft('full', userId)
      const repeatVersion = canRepeatPortion ? bankVersion.current : QUESTION_BANK_VERSION
      handleReturnToIntro()
      if (otherDraft && otherDraft.seed !== seed) { applyDraft(otherDraft) }
      else { handleStart(newQuestions, true, repeatVersion) }
    } catch {
      toaster.error({ title: tc('loadErrorTitle'), description: tc('loadErrorText') })
    }
  }, [canRepeatPortion, currentQuestions, userId, handleReturnToIntro, seed, applyDraft, handleStart, tc])

  const canContinue = isAuthenticated && !submitError && progress && progress.availableCount > 0

  // INTRO
  if (state === 'intro') {
    return (
      <QuizIntro
        bankUnavailable={bankUnavailable}
        onAcknowledgeNotice={async () => {
          const acknowledged = await acknowledgeScoringNoticeAction()
          if (acknowledged) { setProgress((current) => current ? { ...current, scoringNotice: [] } : null) }
          return acknowledged
        }}
        onRetrySave={submitError && isAuthenticated
          ? () => {
            const pending = pendingSubmission.current
            if (pending) { void submitPending(pending, 'intro') }
          }
          : undefined}
        onStart={async () => {
          let startingQuestions = currentQuestions
          if (bankUnavailable) {
            try {
              startingQuestions = await getRandomQuestionsAction(50)
              setCurrentQuestions(startingQuestions)
              setBankUnavailable(false)
              if (startingQuestions.length === 0 || invalidDraft) { return }
            } catch {
              toaster.error({ title: tc('loadErrorTitle'), description: tc('loadErrorText') })
              return
            }
          }
          if (startingQuestions.length === 0) { return }
          if (invalidDraft) {
            clearQuizDraft('full', userId)
            setInvalidDraft(false)
          }
          handleStart(startingQuestions)
        }}
        invalidDraft={invalidDraft}
        isAuthenticated={isAuthenticated}
        userId={userId}
        questionCount={currentQuestions.length}
        progress={progress}
        initialDisclaimerAccepted={initialDisclaimerAccepted}
      />
    )
  }

  if (state === 'guidance') {
    return (
      <QuizGuidance
        isAuthenticated={isAuthenticated}
        onContinue={() => {
          persistDraft({ phase: 'mood' })
          setState('mood')
        }}
      />
    )
  }

  // MOOD CHECK-IN (5.9.2) — перед каждой новой порцией вопросов
  if (state === 'mood') {
    return (
      <MoodCheckIn
        onSubmit={handleMoodDone}
        onSkip={() => handleMoodDone(null)}
        onShowGuidance={() => {
          persistDraft({ phase: 'guidance' })
          setState('guidance')
        }}
      />
    )
  }

  // Нет вопросов в БД — показываем сообщение
  if (state === 'quiz' && shuffledQuestions.length === 0) {
    return (
      <Container maxW="md" py={16}>
        <VStack gap={6} textAlign="center">
          <h1 className="hz-chapter">{t('noQuestions')}</h1>
          <Text color="fg.muted">{t('noQuestionsHint')}</Text>
          <button type="button" className="hz-button" onClick={() => handleReturnToIntro()}>
            {t('backToIntro')}
          </button>
        </VStack>
      </Container>
    )
  }

  // QUIZ
  if (state === 'paused') {
    return (
      <QuizPausedPortion
        number={currentIndex + 1}
        temporary={isPauseTemporary}
        onResume={handleResume}
        onReset={() => handleReturnToIntro(true)}
      />
    )
  }

  if (state === 'quiz' && currentQuestion) {
    return (
      <Container maxW="3xl" pt={{ base: 5, md: 8 }} pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
        <VStack gap={{ base: 5, md: 6 }}>
          <QuizProgressBar
            current={currentIndex}
            positionId={positionId}
            total={shuffledQuestions.length}
            answered={answers.size}
            skipped={skipped.size}
            globalProgress={progress
              ? {
                totalAnswered: progress.totalAnswered + answers.size,
                totalQuestions: progress.totalQuestions,
              }
              : undefined}
          />
          <QuizQuestionCard
            // key на id вопроса — размонтирует/монтирует карточку заново при смене
            // вопроса, сбрасывая локальный стейт (optimisticIndex/justAnswered) без
            // отдельного эффекта-синхронизации
            key={currentQuestion.id}
            scenario={isRu ? currentQuestion.scenario : currentQuestion.scenarioEn}
            options={shuffledOptions}
            selectedOption={answers.get(currentQuestion.id)}
            isSkipped={skipped.has(currentQuestion.id)}
            positionId={positionId}
            autoAdvance={autoAdvance}
            onAutoAdvanceChange={handleAutoAdvanceChange}
            onPause={handlePause}
            isLastQuestion={currentIndex === shuffledQuestions.length - 1}
            onAnswer={handleAnswer}
            onNext={handleNext}
            onPrevious={currentIndex > 0 ? () => handleChangeIndex(currentIndex - 1) : undefined}
            onSkip={handleSkip}
          />
          {showPortionReview && (
            <QuizPortionReview
              answered={answers.size}
              skipped={skipped.size}
              unresolved={unresolvedQuestions.length}
              onCancel={() => setShowPortionReview(false)}
              onReturn={() => {
                const firstUnresolved = shuffledQuestions.findIndex(({ id }) => id === unresolvedQuestions[0]?.id)
                handleChangeIndex(answers.size === 0 ? 0 : Math.max(firstUnresolved, 0))
                setShowPortionReview(false)
              }}
              onFinish={() => void handleFinish([...skipped, ...unresolvedQuestions.map(({ id }) => id)])}
              onDiscard={() => {
                setShowPortionReview(false)
                handleReturnToIntro()
              }}
            />
          )}
        </VStack>
      </Container>
    )
  }

  // LOADING MORE
  if (state === 'loading_more') {
    return (
      <Container maxW="md" py={16}>
        <VStack gap={4} textAlign="center">
          <p role="status" className="hz-title">{tc('loadingMore')}</p>
        </VStack>
      </Container>
    )
  }

  // SUBMITTING
  if (state === 'submitting') {
    return (
      <Container maxW="md" py={16}>
        <VStack gap={4} textAlign="center">
          <h1 className="hz-title">{t('submitting')}</h1>
          <QuizPortionSummary portion={{ answered: answers.size, skipped: skipped.size, saveStatus: 'saving' }} />
        </VStack>
      </Container>
    )
  }

  // RESULTS
  if (state === 'results' && scores) {
    return (
      <>
        {submitError && (
          <Container maxW="2xl" py={2}>
            <VStack gap={2}>
              <Text role="alert" color="error.fg" fontSize="sm" textAlign="center">
                {t('submitError')}
              </Text>
              <Button
                size="sm"
                minH="11"
                variant="outline"
                colorPalette="red"
                loading={false}
                onClick={() => {
                  const pending = pendingSubmission.current
                  if (pending && pending.userId === userId && pending.seed === seed) {
                    void submitPending(pending, 'results')
                  }
                }}
              >
                {tc('retry')}
              </Button>
            </VStack>
          </Container>
        )}
        <QuizResults
          savedSessionId={savedSessionId}
          evidence={evidence}
          scores={scores}
          confidence={confidence}
          relevantCounts={relevantCounts}
          averagedScores={averagedScores}
          isAuthenticated={isAuthenticated}
          userId={userId}
          canRepeatPortion={canRepeatPortion}
          hasUnsavedResult={!isAuthenticated || !!submitError}
          reportMethodology={reportMethodology}
          portion={{
            answered: answers.size,
            skipped: skipped.size,
            saveStatus: submitError ? 'failed' : isAuthenticated ? 'saved' : 'inTab',
          }}
          onRestart={canContinue
            ? () => handleReturnToIntro()
            : handleRestartAttempt}
          onContinue={canContinue ? handleContinue : undefined}
          newAchievements={newAchievements}
          rankInfo={rankInfo}
          xpCountedToday={xpCountedToday}
          progress={progress
            ? {
              totalAnswered: progress.totalAnswered,
              totalQuestions: progress.totalQuestions,
              coveragePercent: progress.coveragePercent,
              availableCount: progress.availableCount,
              hasOnlyUpdatedQuestions: progress.hasOnlyUpdatedQuestions,
              sessionsCount: progress.sessionsCount,
            }
            : undefined}
        />
      </>
    )
  }

  return null
}
