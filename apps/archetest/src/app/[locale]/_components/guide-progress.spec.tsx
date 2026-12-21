import { render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { getGuideForecast } from '../_actions/guide-forecast.action'
import { formatGuideTiming, GuideProgress } from './guide-progress'
vi.mock('../_actions/guide-forecast.action', () => ({ getGuideForecast: vi.fn() }))

it('отличает точный срок от диапазона и равных квантилей', () => {
  expect(formatGuideTiming({ low: 1, high: 1, exact: true }, 'ru')).toBe('Ещё 1 порция')
  expect(formatGuideTiming({ low: 2, high: 2, exact: false }, 'ru')).toBe('Около 2 порций')
  expect(formatGuideTiming({ low: 1, high: 3, exact: false }, 'en')).toBe('Usually 1–3 more rounds')
})
it('объясняет цель, пропуски и исчерпание, не оставляет предыдущему зрителю чужой прогноз', async () => {
  vi.mocked(getGuideForecast).mockResolvedValueOnce({
    started: true,
    topics: {},
    axes: {
      INA: {
        status: 'available',
        answered: 3,
        total: 9,
        missing: 2,
        target: 5,
        range: { low: 1, high: 2, exact: false },
      },
      HYI: { status: 'complete', answered: 9, total: 9, missing: 0, target: null, range: null },
    } as never,
  }).mockResolvedValue(null)
  const { rerender } = render(<GuideProgress owner="owner" lang="ru" />)
  await screen.findByText(/Обычно ещё 1–2 порции/)
  expect(screen.getByText(/3 из 9/)).toBeTruthy()
  expect(screen.getByText(/9 из 9/)).toBeTruthy()
  expect(screen.getByText(/Начатая порция учтена/)).toBeTruthy()
  rerender(<GuideProgress owner="other" lang="ru" />)
  await waitFor(() => expect(screen.queryByText(/3 из 9/)).toBeNull())
})
