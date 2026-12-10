import { expect, it } from 'vitest'
import { getQuestionCopy } from './question-copy'

it('выносит период и условие пропуска из английского заголовка', () => {
  const scenario =
    'Over the past six months, how often do you feel this way? If you have not experienced such situations or cannot answer, skip this question.'
  expect(getQuestionCopy(scenario)).toEqual({
    question: 'How often do you feel this way?',
    note:
      'Consider the past six months. If you have not experienced such situations or cannot answer, skip this question.',
  })
})

it('оставляет короткую ситуацию вместе с вопросом, если она нужна для понимания', () => {
  const scenario = 'Коллега неожиданно предлагает вам помощь с проектом. Ваша реакция?'
  expect(getQuestionCopy(scenario)).toEqual({ question: scenario, note: '' })
})
