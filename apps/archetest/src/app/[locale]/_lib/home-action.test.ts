import { expect, it } from 'vitest'
import { chooseHomeAction, EMPTY_HOME_LOCAL_STATE, type HomeLocalState } from './home-action'
import type { HomeProgress } from './home-progress'

const guest: HomeProgress = { userId: null, progress: null, unavailable: false }
const counters = {
  totalAnswered: 0,
  totalSkipped: 0,
  totalQuestions: 100,
  coveragePercent: 0,
  availableCount: 90,
  hasOnlyUpdatedQuestions: false,
  sessionsCount: 0,
}
const owner = (values: Partial<typeof counters> = {}): HomeProgress => ({
  userId: 'fixture-owner',
  progress: { ...counters, ...values },
  unavailable: false,
})

it.each(
  [
    [guest, {}, 'start', '/test', false, false],
    [guest, { pending: 'preview', draft: 'valid' }, 'result', '/test#quiz-results', false, true],
    [owner(), { pending: 'retry', draft: 'invalid' }, 'save', '/test#quiz-results', false, true],
    [owner({ totalAnswered: 23, availableCount: 0 }), { draft: 'valid' }, 'resume', '/test', true, true],
    [guest, { draft: 'invalid' }, 'open', '/test', false, true],
    [{ ...guest, unavailable: true }, {}, 'open', '/test', false, false],
    [owner({ totalAnswered: 23, availableCount: 0 }), {}, 'profile', '/profile', false, true],
    [owner({ availableCount: 0 }), {}, 'example', '/example', false, false],
    [
      owner({ totalAnswered: 100, availableCount: 1, hasOnlyUpdatedQuestions: true }),
      {},
      'updated',
      '/test',
      true,
      true,
    ],
    [owner({ sessionsCount: 1 }), {}, 'resume', '/test', false, true],
  ] as const,
)('выбирает одно действие для %#', (data, state, key, href, showProfile, collapseExample) => {
  const local: HomeLocalState = { ...EMPTY_HOME_LOCAL_STATE, ...state }
  expect(chooseHomeAction(data, local)).toMatchObject({ key, href, showProfile, collapseExample })
})
