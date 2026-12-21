import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import en from '../../../../../messages/en.json'
import ru from '../../../../../messages/ru.json'
import type { PersonalityRadarChart } from '../../_components/personality-radar-chart'
import { computeScoresCore } from '../../_lib/scoring-core'
import { ResultHistory } from './result-history'

vi.mock('../../_components/personality-radar-chart', () => ({
  PersonalityRadarChart: ({ data, onScaleSelect }: ComponentProps<typeof PersonalityRadarChart>) => (
    <div aria-label="Fixture radar">
      {data.map(({ type, value }) => (
        <button
          type="button"
          key={type}
          data-radar-scale={type}
          onClick={() => onScaleSelect?.(type)}
        >
          {type} {value}
        </button>
      ))}
    </div>
  ),
}))

type HistoryData = ComponentProps<typeof ResultHistory>['data']
const baseline = computeScoresCore([])

function snapshot(id: string, date: string, score: number, relevant: number) {
  return {
    id,
    completedAt: new Date(date),
    profile: {
      normalized: { ...baseline.normalized, PAR: score },
      relevantCounts: { ...baseline.relevantCounts, PAR: relevant },
      confidence: { ...baseline.confidence, PAR: relevant ? 'low' : 'insufficient' },
    },
  } satisfies HistoryData['snapshots'][number]
}

const snapshots = [
  snapshot('first', '2026-12-02T12:00:00Z', 20, 9),
  snapshot('second', '2026-12-03T12:00:00Z', 27, 12),
  snapshot('third', '2026-12-04T12:00:00Z', 31, 15),
]

function setup(items = snapshots, scales: HistoryData['scales'] = [{ code: 'PAR', label: 'Guardian' }]) {
  return render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <ResultHistory data={{ portions: [], scales, snapshots: items }} />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
}

it('открывает сравнение для недавнего изменения и возвращает фокус', async () => {
  setup()
  fireEvent.click(screen.getByRole('button', { name: en.history.exploreChange }))
  expect(screen.getByText(en.history.observe)).toBeVisible()
  expect(screen.getByText(en.history.added.replace('{count}', '3'))).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: en.history.backToRadar }))
  expect(await screen.findByRole('button', { name: en.history.exploreChange })).toHaveFocus()
})

function buttons() {
  return within(screen.getByRole('group', { name: en.history.timeline })).getAllByRole('button')
}

afterEach(() => vi.useRealTimers())

it('выбор даты меняет радар, воспроизведение можно остановить и открыть шкалу', () => {
  vi.useFakeTimers()
  setup()
  expect(buttons()[2]).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(screen.getByRole('button', { name: en.history.play }))
  expect(screen.getByRole('button', { name: 'PAR 20' })).toBeVisible()
  act(() => vi.advanceTimersByTime(2000))
  expect(screen.getByRole('button', { name: 'PAR 27' })).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: en.history.pause }))
  act(() => vi.advanceTimersByTime(4000))
  expect(buttons()[1]).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(buttons()[0])
  const radarScale = screen.getByRole('button', { name: 'PAR 20' })
  fireEvent.click(radarScale)
  expect(screen.getByRole('heading', { name: 'Guardian' })).toBeVisible()
  expect(screen.getByRole('status')).not.toHaveTextContent(/pp\b/)
  expect(screen.getByRole('status')).toHaveTextContent('20%')
  fireEvent.click(screen.getByRole('button', { name: en.history.backToRadar }))
  expect(buttons()[0]).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: 'PAR 20' })).toBeVisible()
})

it('для одной даты нет воспроизведения, при размонтировании таймер остановлен', () => {
  const first = setup(snapshots.slice(0, 1))
  expect(buttons()).toHaveLength(1)
  expect(screen.queryByRole('button', { name: en.history.play })).toBeNull()
  first.unmount()

  vi.useFakeTimers()
  const other = setup()
  const baselineTimers = vi.getTimerCount()
  fireEvent.click(screen.getByRole('button', { name: en.history.play }))
  expect(vi.getTimerCount()).toBeGreaterThan(baselineTimers)
  other.unmount()
  act(() => vi.advanceTimersByTime(5000))
  expect(screen.queryByRole('group', { name: en.history.timeline })).toBeNull()
})

it('оставляет измеренный ноль, пропускает отсутствующий результат и не делит на ноль при равном времени', () => {
  const date = '2026-12-02T12:00:00Z'
  setup([
    snapshot('zero', date, 0, 9),
    snapshot('missing', date, 99, 0),
    snapshot('later', date, 20, 10),
  ])
  fireEvent.click(screen.getByRole('button', { name: 'PAR 20' }))
  const graph = screen.getByRole('group', { name: en.history.chart })
  expect(within(graph).getAllByRole('button')).toHaveLength(2)
  expect(within(graph).getByRole('button', { name: /0%.*9\sanswers/ })).toBeInTheDocument()
  expect(graph.querySelector('polyline')).toBeNull()
  expect(screen.getByRole('status')).not.toHaveTextContent(/pp\b/)
})

it('выбирает день радара, сообщает о замене и сбрасывает сравнение при смене истории', () => {
  const view = (items: HistoryData['snapshots']) => (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={ru} timeZone="Europe/Moscow">
        <ResultHistory data={{ portions: [], scales: [{ code: 'PAR', label: 'Страж' }], snapshots: items }} />
      </NextIntlClientProvider>
    </ChakraProvider>
  )
  const { rerender } = render(view([
    snapshots[0],
    { ...snapshot('repeat', '2026-12-02T21:15:00Z', 0, 9), replacements: { PAR: 'answer' } },
    snapshot('sameDay', '2026-12-03T08:00:00Z', 0, 9),
    snapshots[2],
  ]))
  fireEvent.click(within(screen.getByRole('group', { name: ru.history.timeline })).getAllByRole('button')[2])
  fireEvent.click(screen.getByRole('button', { name: 'PAR 0' }))
  const status = screen.getByRole('status')
  expect(status).toHaveAttribute('aria-atomic', 'true')
  expect(status).toHaveTextContent(/20\s?%.*9 ответов.*0\s?%.*9 ответов.*[-−]20 п\. п\./)
  expect(status).toHaveTextContent(/заменили ответ/i)
  expect(screen.getByRole('combobox', { name: ru.history.earlier })).toHaveValue('first')
  rerender(view([snapshot('other', '2026-12-05', 65, 10)]))
  expect(screen.queryByRole('status')).toBeNull()
  expect(screen.getByRole('button', { name: 'PAR 65' })).toBeVisible()
})

it('при неизменной оценке показывает рост покрытия, не додумывает причину изменения при равном числе ответов', () => {
  setup([snapshots[0], snapshot('second', '2026-12-03', 20, 10), snapshot('third', '2026-12-04', 25, 10)])
  fireEvent.click(screen.getByRole('button', { name: 'PAR 25' }))
  expect(screen.getByRole('status')).toHaveTextContent(/cannot tell why/i)
  fireEvent.change(screen.getByRole('combobox', { name: en.history.later }), { target: { value: 'second' } })
  expect(screen.getByRole('status')).toHaveTextContent(/unchanged/i)
  expect(screen.getByRole('status')).toHaveTextContent(/increased by 1/i)
})

it('не соединяет несопоставимые точки и не предлагает толкование по шкале периода', () => {
  const items = snapshots.slice(0, 2).map((row, index) => ({
    ...row,
    profile: {
      normalized: { ...row.profile.normalized, BAR: index * 35 },
      relevantCounts: { ...row.profile.relevantCounts, BAR: index ? 8 : 12 },
      confidence: { ...row.profile.confidence, BAR: 'low' as const },
    },
  }))
  setup(items, [{ code: 'BAR', label: 'Period' }])
  fireEvent.click(screen.getByRole('button', { name: 'BAR 35' }))
  expect(screen.getByRole('status')).toHaveTextContent(/0%.*12 answers.*35%.*8 answers.*cannot be compared directly/)
  expect(screen.getByRole('status')).toHaveTextContent(/Only you can see/)
  expect(screen.getByRole('group', { name: en.history.chart }).querySelector('polyline')).toBeNull()
  expect(screen.queryByText(en.history.observe)).toBeNull()
})

it('показывает первое покрытие отдельно от измеренного нуля, без разницы', () => {
  setup([snapshot('first', '2026-12-01', 0, 0), snapshot('second', '2026-12-02', 0, 5)])
  fireEvent.click(screen.getByRole('button', { name: 'PAR 0' }))
  expect(screen.getByRole('status')).toHaveTextContent(/No score.*0 answers.*0%.*5 answers.*now enough answers/)
  expect(screen.getByRole('status')).not.toHaveTextContent(/pp\b/)
})

it.each(
  [
    [0, en.history.notEnoughAnswers],
    [1, en.history.onePoint],
  ] as const,
)('при %s пригодной точке отображает только пояснение', (valid, message) => {
  setup([snapshot('first', '2026-12-02T12:00:00Z', 0, valid ? 9 : 0)])
  fireEvent.change(screen.getByRole('combobox', { name: en.history.openScale }), { target: { value: 'PAR' } })
  expect(screen.getByText(message)).toBeVisible()
  expect(screen.queryByRole('group', { name: en.history.chart })).toBeNull()
})

it('показывает оси только с баллом на выбранную дату и сохраняет измеренный ноль', () => {
  const later = snapshot('later', '2026-12-04T12:00:00Z', 20, 9)
  later.profile.normalized.HON = 60
  later.profile.relevantCounts.HON = 2
  setup([
    snapshot('empty', '2026-12-02T12:00:00Z', 90, 0),
    snapshot('zero', '2026-12-03T12:00:00Z', 0, 9),
    later,
  ], [{ code: 'PAR', label: 'Guardian' }, { code: 'HON', label: 'Honesty' }])
  expect(screen.getByRole('button', { name: 'HON 60' })).toBeVisible()
  fireEvent.click(buttons()[1])
  expect(screen.getByRole('button', { name: 'PAR 0' })).toBeVisible()
  expect(screen.queryByRole('button', { name: /^HON/ })).toBeNull()
  fireEvent.click(buttons()[0])
  expect(screen.queryByLabelText('Fixture radar')).toBeNull()
  expect(screen.getByText(en.history.noSavedAnswers)).toBeVisible()
})

it('две даты показывают отрицательную разницу и возвращают фокус на ось', async () => {
  setup([
    snapshots[1],
    snapshot('third', '2026-12-04T12:00:00Z', 20, 15),
  ])
  fireEvent.click(screen.getByRole('button', { name: 'PAR 20' }))
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Guardian' })).toHaveFocus())
  expect(screen.getByRole('status')).toHaveTextContent(/[-−]7 pp/)
  expect(within(screen.getByRole('combobox', { name: en.history.earlier })).getAllByRole('option')).toHaveLength(1)
  expect(within(screen.getByRole('combobox', { name: en.history.later })).getAllByRole('option')).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: en.history.backToRadar }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'PAR 20' })).toHaveFocus())
})

it('для трёх дат удерживает порядок пары, выбор шкалы из списка возвращает фокус в список', async () => {
  setup()
  fireEvent.change(screen.getByRole('combobox', { name: en.history.openScale }), { target: { value: 'PAR' } })
  const first = screen.getByRole('combobox', { name: en.history.earlier })
  const second = screen.getByRole('combobox', { name: en.history.later })
  fireEvent.change(second, { target: { value: 'second' } })
  expect(first).toHaveValue('first')
  expect(second).toHaveValue('second')
  expect(screen.getByRole('status')).toHaveTextContent('+7 pp')
  fireEvent.change(first, { target: { value: 'second' } })
  expect(second).toHaveValue('third')
  expect(screen.getByRole('status')).toHaveTextContent('+4 pp')
  fireEvent.click(screen.getByRole('button', { name: en.history.backToRadar }))
  await waitFor(() => expect(screen.getByRole('combobox', { name: en.history.openScale })).toHaveFocus())
  expect(buttons()[2]).toHaveAttribute('aria-pressed', 'true')
})
