import type { HomeProgress } from './home-progress'

export type HomeLocalState = {
  pending: 'none' | 'preview' | 'retry'
  draft: 'none' | 'valid' | 'invalid'
}

export const EMPTY_HOME_LOCAL_STATE: HomeLocalState = { pending: 'none', draft: 'none' }

export function chooseHomeAction(
  { progress, unavailable }: HomeProgress,
  { pending, draft }: HomeLocalState,
) {
  const hasAnswers = (progress?.totalAnswered ?? 0) > 0
  const returning = hasAnswers || (progress?.sessionsCount ?? 0) > 0
  const collapseExample = returning || pending !== 'none' || draft !== 'none'
  const exhausted = progress?.availableCount === 0

  function action(
    key: 'result' | 'save' | 'resume' | 'open' | 'profile' | 'example' | 'updated' | 'start',
    href: '/test' | '/test#quiz-results' | '/profile' | '/example',
  ) {
    return { key, href, showProfile: hasAnswers && key !== 'profile', collapseExample, exhausted }
  }

  if (pending === 'preview') { return action('result', '/test#quiz-results') }
  if (pending === 'retry') { return action('save', '/test#quiz-results') }
  if (draft === 'valid') { return action('resume', '/test') }
  if (draft === 'invalid' || unavailable) { return action('open', '/test') }
  if (exhausted) { return hasAnswers ? action('profile', '/profile') : action('example', '/example') }
  if (progress?.hasOnlyUpdatedQuestions) { return action('updated', '/test') }
  return action(returning ? 'resume' : 'start', '/test')
}
