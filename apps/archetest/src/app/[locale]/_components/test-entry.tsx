import { getSession } from '@/lib/auth'
import { getDisclaimerStatusAction } from '../_actions/disclaimer.action'
import { getQuizProgressAction, getRandomQuestionsAction } from '../_actions/quiz.action'
import { QUESTION_BANK_UNAVAILABLE } from '../_data/question-bank-version'
import { QuizContainer } from './quiz-container'

export async function TestEntry() {
  const [session, questions] = await Promise.all([
    getSession(),
    getRandomQuestionsAction(50).catch((error: unknown) => {
      if (error instanceof Error && error.message === QUESTION_BANK_UNAVAILABLE) { return null }
      throw error
    }),
  ])
  const isAuthenticated = !!session

  // Загружаем прогресс и статус дисклеймера для авторизованных пользователей
  const [progress, disclaimerAccepted] = isAuthenticated
    ? await Promise.all([getQuizProgressAction(), getDisclaimerStatusAction()])
    : [null, false]

  return (
    <QuizContainer
      key={session?.user.id ?? 'guest'}
      userId={session?.user.id ?? null}
      questions={questions ?? []}
      initialBankUnavailable={questions === null}
      isAuthenticated={isAuthenticated}
      initialProgress={progress}
      initialDisclaimerAccepted={disclaimerAccepted}
    />
  )
}
