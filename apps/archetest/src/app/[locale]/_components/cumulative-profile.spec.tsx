import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import type { QuizProgress } from '../_actions/quiz.action'
import { computeScoresCore } from '../_lib/scoring-core'
import { CumulativeProfile } from './cumulative-profile'

vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}))
vi.mock('./profile-details', () => ({ ProfileDetails: () => null }))
vi.mock('./personality-radar-chart', () => ({
  PersonalityRadarChart: ({ data }: { data: Array<{ type: string; value: number }> }) => (
    <output aria-label="RADAR">{data.find((item) => item.type === 'PAR')?.value}</output>
  ),
}))

afterEach(() => window.history.replaceState(null, '', window.location.pathname))

const empty: QuizProgress = {
  totalAnswered: 0,
  totalSkipped: 0,
  totalQuestions: 2209,
  coveragePercent: 0,
  availableCount: 2209,
  sessionsCount: 0,
  cumulativeScores: null,
  averagedScores: null,
}

function profile(progress: QuizProgress) {
  return (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="en" messages={en}>
        <CumulativeProfile progress={progress} userId="test-owner" />
      </NextIntlClientProvider>
    </ChakraProvider>
  )
}

it('показывает накопленный балл и монтирует одну цель печати при повторном открытии', () => {
  const scores = computeScoresCore([])
  const progress: QuizProgress = {
    ...empty,
    averagedScores: { ...scores.normalized, PAR: 21 },
    cumulativeScores: {
      ...scores,
      normalized: { ...scores.normalized, PAR: 61 },
      relevantCounts: { ...scores.relevantCounts, PAR: 15 },
    },
    reportMethodology: { bankVersion: 4, scoringVersion: 2, calculatedAt: '2026-12-16T00:00:00.000Z' },
  }
  const view = render(profile(progress))
  const reportCount = () => document.querySelectorAll('#cumulative-result-report').length
  expect(screen.queryByLabelText('RADAR')).toBeNull()
  fireEvent.click(screen.getByRole('link', { name: 'Charts' }))
  expect(screen.getByLabelText('RADAR')).toHaveTextContent('61')
  expect(screen.getByText(en.profileSections.hexagramPartial)).toBeVisible()
  expect(reportCount()).toBe(1)
  view.rerender(null)
  expect(reportCount()).toBe(0)
  view.rerender(profile(progress))
  expect(reportCount()).toBe(1)
  expect(document.querySelector('[data-report-methodology]')).toHaveTextContent(/Question bank 4.*Scoring 2/)
})

it('разбирает черту по накопленным ответам и убирает разбор у старого профиля без счётчиков', () => {
  const scores = computeScoresCore([])
  const view = render(profile({
    ...empty,
    cumulativeScores: {
      ...scores,
      normalized: { ...scores.normalized, PAR: 60 },
      relevantCounts: { ...scores.relevantCounts, PAR: 18 },
      confidence: { ...scores.confidence, PAR: 'moderate' },
    },
  }))
  expect(screen.getByRole('heading', { name: en.profilePage.title, level: 1 })).toHaveAttribute('id', 'profile-summary')
  expect(document.querySelector('[data-trait-code="PAR"]')).toBeVisible()
  fireEvent.click(document.querySelector('[data-trait-code="PAR"]')!)
  expect(document.getElementById('trait-PAR')).toBeVisible()
  fireEvent.click(screen.getByRole('link', { name: 'Charts' }))
  expect(document.querySelector('[data-report-charts]')).toBeVisible()
  fireEvent.click(screen.getByRole('link', { name: 'Portrait' }))
  expect(document.getElementById('trait-PAR')).toBeVisible()
  view.rerender(profile({ ...empty, averagedScores: scores.normalized }))
  expect(document.getElementById('trait-PAR')).not.toBeInTheDocument()
})

it('показывает средние без PDF, а пустому профилю оставляет переход в историю', () => {
  const scores = computeScoresCore([])
  const view = render(profile({ ...empty, averagedScores: { ...scores.normalized, PAR: 21 } }))
  fireEvent.click(screen.getByRole('link', { name: 'Charts' }))
  expect(screen.getByLabelText('RADAR')).toHaveTextContent('21')
  expect(document.getElementById('cumulative-result-report')).toBeNull()
  view.rerender(profile(empty))
  expect(screen.queryByLabelText('RADAR')).not.toBeInTheDocument()
  expect(screen.getByRole('link')).toHaveAttribute('href', '/history')
})

it('обновляет рабочие подсказки из накопленных данных и объясняет старый профиль без счётчиков', () => {
  const scores = computeScoresCore([])
  const averagedScores = { ...scores.normalized, KAN: 95, ALX: 95 }
  const view = render(profile({
    ...empty,
    averagedScores,
    cumulativeScores: {
      ...scores,
      normalized: { ...scores.normalized, KAN: 81 },
      relevantCounts: { ...scores.relevantCounts, KAN: 21 },
      confidence: { ...scores.confidence, KAN: 'moderate' },
    },
  }))
  expect(screen.getByRole('link', { name: 'How to work with me' })).toHaveAttribute('href', '#work-with-me')
  fireEvent.click(screen.getByRole('link', { name: 'How to work with me' }))
  const chapter = () => within(screen.getByRole('region', { name: 'How to work with me' }))
  expect(chapter().getByText(/KAN.*81%/)).toBeVisible()
  expect(chapter().queryByText(/ALX/)).not.toBeInTheDocument()
  view.rerender(profile({ ...empty, averagedScores }))
  expect(chapter().queryByText(/KAN/)).not.toBeInTheDocument()
  expect(chapter().getByText(/enough evidence/)).toBeVisible()
})

it('оставляет радар доступным по старой ссылке на Шаткону, когда есть только средние', () => {
  const scores = computeScoresCore([])
  window.history.replaceState(null, '', '#report-hexagram')
  try {
    render(profile({ ...empty, averagedScores: { ...scores.normalized, PAR: 21 } }))
    expect(screen.getByLabelText('RADAR')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Triads' })).toBeNull()
  } finally {
    window.history.replaceState(null, '', window.location.pathname)
  }
})
