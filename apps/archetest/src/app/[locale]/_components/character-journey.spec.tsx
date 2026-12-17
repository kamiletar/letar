import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import ru from '../../../../messages/ru.json'
import { Perspectives } from '../perspectives/perspectives'
import { TraitExploration } from './character-journey'
import { ReportFeedback } from './report-feedback'

const analytics = vi.hoisted(() => ({ consent: false, track: vi.fn() }))
vi.mock('@letar/ui/use-analytics-consent', () => ({ useAnalyticsConsent: () => analytics.consent }))
vi.mock('@letar/analytics', () => ({ trackEvent: analytics.track }))
vi.mock('@/i18n/navigation', () => ({ Link: ({ children }: { children: ReactNode }) => <span>{children}</span> }))
function mount(child: ReactNode) {
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={ru}>{child}</NextIntlClientProvider>
    </ChakraProvider>,
  )
}
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  analytics.consent = false
  analytics.track.mockClear()
})
const t = ru.journey
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
it('показывает только запрошенные примеры выбранной черты и скрывает их снова', () => {
  const row = {
    scenario: 'Ситуация',
    scenarioEn: 'Scenario',
    answer: 'Мой выбор',
    answerEn: 'Mine',
    kind: 'direct' as const,
  }
  mount(
    <TraitExploration
      trait={{ code: 'PAR', example: { title: 'Проверка' } }}
      evidence={[{ ...row, code: 'PAR' }, { ...row, code: 'SZD', answer: 'Другой ответ' }]}
    />,
  )
  expect(screen.queryByText(row.answer)).toBeNull()
  click(t.evidence)
  expect(screen.getByText(row.answer)).toBeTruthy()
  expect(screen.queryByText('Другой ответ')).toBeNull()
  click(t.evidence)
  expect(screen.queryByText(row.answer)).toBeNull()
})
it('передаёт только выбранные категории по явному действию с согласием', () => {
  analytics.consent = true
  vi.stubGlobal('umami', { track: vi.fn() })
  mount(<ReportFeedback />)
  fireEvent.change(screen.getByLabelText(t.intent), { target: { value: '1' } })
  expect(analytics.track).not.toHaveBeenCalled()
  click(t.send)
  expect(analytics.track).toHaveBeenCalledExactlyOnceWith('report-feedback', { intent: 'yes' })
})
it('даже при загруженной аналитике без согласия доступна только копия', () => {
  vi.stubGlobal('umami', { track: vi.fn() })
  mount(<ReportFeedback />)
  fireEvent.change(screen.getByLabelText(t.intent), { target: { value: '1' } })
  expect(screen.getByText(t.copy)).toBeTruthy()
  expect(screen.queryByText(t.send)).toBeNull()
  expect(analytics.track).not.toHaveBeenCalled()
})
it('требует согласия на код, отзывает при правке и стирает выбор при сбросе', () => {
  mount(<Perspectives />)
  click(t.observer)
  const choose = (v: string) => fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: v } })
  choose('3')
  click(t.getCode)
  expect(screen.queryByText(/^AT1-/)).toBeNull()
  fireEvent.click(screen.getByLabelText(t.agree))
  click(t.getCode)
  expect(screen.getByText('AT1-30000-00000')).toBeTruthy()
  choose('2')
  expect(screen.queryByText(/^AT1-/)).toBeNull()
  expect((screen.getByLabelText(t.agree) as HTMLInputElement).checked).toBe(false)
  click(t.clear)
  click(t.me)
  expect((screen.getAllByRole('combobox')[0] as HTMLSelectElement).value).toBe('0')
})
