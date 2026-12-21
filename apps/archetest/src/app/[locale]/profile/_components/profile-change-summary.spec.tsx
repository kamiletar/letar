import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import en from '../../../../../messages/en.json'
import ru from '../../../../../messages/ru.json'
import { ALL_SCALE_CODES } from '../../_data/personality-types'
import { findRecentProfileChange, type ProfileHistorySnapshot } from '../../_lib/profile-history'
import { computeScoresCore } from '../../_lib/scoring-core'
import { ProfileChangeSummary } from './profile-change-summary'

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}))

const base = computeScoresCore([])
const previous = {
  ...base,
  normalized: { ...base.normalized, PAR: 20, OBC: 15, HIS: 47 },
  relevantCounts: { ...base.relevantCounts, PAR: 9, OBC: 2, HIS: 1 },
  confidence: { ...base.confidence, PAR: 'low' as const },
}
const current = {
  ...previous,
  normalized: { ...previous.normalized, PAR: 27 },
  relevantCounts: { ...previous.relevantCounts, PAR: 10, OBC: 9 },
  confidence: { ...previous.confidence, OBC: 'low' as const },
}
const earlier = { id: 'first', completedAt: new Date('2026-12-01T12:00:00Z'), profile: previous }
const later = { id: 'second', completedAt: new Date('2026-12-02T12:00:00Z'), profile: current }

function setup(locale: 'en' | 'ru', snapshots: ProfileHistorySnapshot[]) {
  return render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : ru} timeZone="UTC">
        <ProfileChangeSummary current={current} snapshots={snapshots} />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
}

it.each(['ru', 'en'] as const)('%s: показывает то же изменение, что история, и переход порога', (locale) => {
  const difference = findRecentProfileChange(
    [earlier, later],
    ALL_SCALE_CODES,
    (date) => date.toISOString().slice(0, 10),
  )
  expect(difference).toMatchObject({ code: 'PAR', difference: 7 })
  setup(locale, [earlier, later])
  expect(
    screen.getByText(
      locale === 'ru' ? /Бдительный страж.*20%.*27%.*\+7 п\. п\./ : /Vigilant Guardian.*20%.*27%.*\+7 pp/,
    ),
  )
    .toBeVisible()
  expect(
    screen.getByText(
      locale === 'ru' ? /Стало больше оснований.*Добросовестный часовщик/ : /More evidence.*Conscientious Watchmaker/,
    ),
  )
    .toBeVisible()
  expect(screen.getByText(locale === 'ru' ? /с небольшим числом ответов: 1/ : /Scales with few answers: 1/))
    .toBeVisible()
  expect(screen.getByRole('link', { name: locale === 'ru' ? ru.history.whatChanged : en.history.whatChanged }))
    .toHaveAttribute('href', '/history#recent-profile-change')
})

it.each(
  [
    ['одна порция', [earlier]],
    ['один день', [earlier, { ...later, completedAt: earlier.completedAt }]],
    ['без новых ответов', [earlier, { ...later, profile: previous }]],
    ['без данных', [earlier, { ...later, profile: null }]],
  ] as const,
)('не придумывает изменение при сценарии «%s»', (_label, snapshots) => {
  setup('en', [...snapshots])
  expect(screen.queryByRole('link', { name: en.history.whatChanged })).toBeNull()
  expect(screen.queryByText(/More evidence for these scales/)).toBeNull()
  expect(screen.getByText(/Scales with few answers: 1/)).toBeVisible()
})
