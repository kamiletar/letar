import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { HomeHero } from './home-hero'

vi.mock('@/i18n/navigation', () => ({
  Link: ({ prefetch: _prefetch, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => <a {...props} />,
}))

const guest = { userId: null, progress: null, unavailable: false }

it.each(['ru', 'en'] as const)('%s: читает первый экран до эффектов и видит одно основное действие', (locale) => {
  const copy = locale === 'ru' ? ru : en
  const view = (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={copy}>
        <HomeHero data={guest} />
      </NextIntlClientProvider>
    </ChakraProvider>
  )
  const html = renderToString(view)
  const head = new DOMParser().parseFromString(html, 'text/html').head
  const coverPreload = head.querySelector('link[rel="preload"][as="image"][href="/horizon/solo.webp"]')
  expect(coverPreload?.getAttribute('fetchpriority')).toBe('high')
  expect(coverPreload?.getAttribute('media')).toBe('screen and (forced-colors: none)')
  expect(html).toContain(copy.home.time)
  expect(html).toContain(copy.home.action.start)
  expect(html).toContain(locale === 'ru' ? '47,1%' : '47.1%')
  expect(html).toContain(locale === 'ru' ? '14 ответов' : '14 answers')
  render(view)
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  const heading = screen.getByRole('heading', { name: copy.quiz.intro.title })
  expect(heading).toBeVisible()
  expect(heading.querySelector('em')).toHaveTextContent(locale === 'ru' ? 'сила' : 'strengths')
  expect(screen.getByRole('link', { name: copy.home.privacy })).toHaveAttribute('href', '/privacy')
  expect(screen.getByRole('link', { name: copy.home.jump })).toHaveAttribute('href', '#situations')
  expect(screen.getByText(copy.home.guest)).toBeVisible()
  expect(screen.getByRole('link', { name: copy.home.action.start })).toHaveAttribute('href', '/test')
  expect(screen.getByRole('link', { name: copy.home.explore })).toHaveAttribute('href', '/example')
  expect(screen.getByText(copy.home.direct.practice)).toBeVisible()
  const next = screen.getByRole('button', { name: copy.home.care.label })
  fireEvent.click(next)
  expect(next).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByText(copy.home.care.practice)).toBeVisible()
  expect(screen.queryByText(copy.home.direct.practice)).toBeNull()
})

it('показывает прогресс и сворачивает образец владельца', () => {
  const view = (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="en" messages={en}>
        <HomeHero
          data={{
            ...guest,
            userId: 'fixture',
            owner: {
              name: 'Dana',
              trait: { code: 'PAR', answered: 17 },
              latest: { date: '2026-10-01T23:00:00Z', answered: 12 },
              scoringNotice: [],
            },
            progress: {
              totalAnswered: 10,
              totalSkipped: 0,
              totalQuestions: 100,
              availableCount: 90,
              sessionsCount: 1,
              coveragePercent: 10,
              hasOnlyUpdatedQuestions: false,
            },
          }}
        />
      </NextIntlClientProvider>
    </ChakraProvider>
  )
  expect(renderToString(view)).not.toContain('href="/horizon/solo.webp"')
  render(view)
  expect(screen.getByRole('heading', { name: 'Welcome back, Dana' })).toBeVisible()
  expect(screen.getByText(/It has 17 answers/)).toBeVisible()
  expect(screen.getByText(/Oct 1, 2026 · 12 answers/)).toBeVisible()
  expect(screen.getByRole('link', { name: en.home.action.profile })).toHaveClass('hz-button')
  expect(screen.getByRole('link', { name: en.home.readSituations })).toHaveAttribute('href', '/profile#situations')
  expect(screen.getByRole('progressbar', { name: en.quiz.intro.yourProgress })).toBeVisible()
  expect(screen.getByRole('link', { name: en.home.action.resume })).toHaveAttribute('href', '/test')
  expect(screen.getByText(en.quiz.intro.exampleSummary).closest('details')).not.toHaveAttribute('open')
  expect(screen.queryByText(en.home.time)).not.toBeInTheDocument()
})
