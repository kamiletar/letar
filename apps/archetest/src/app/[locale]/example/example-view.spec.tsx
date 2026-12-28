import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider, useLocale } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { PROFILE_SCALE_COUNT } from '../_data/bank-stats'
import { ExampleView } from './_components/example-view'

vi.mock('@/app/_hooks/use-psychologist', () => ({ useShowClinicalNames: () => false }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={(useLocale() === 'en' ? '/en' : '') + href}>{children}</a>
  ),
}))

afterEach(() => vi.unstubAllGlobals())

it.each(['ru', 'en'] as const)('%s: показывает три раскрытия и локализованный переход к тесту', (locale) => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  const copy = locale === 'ru' ? ru : en
  const { container } = render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={copy}>
        <ExampleView />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  const main = screen.getByRole('main')
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  expect(within(main).getByRole('heading', { name: copy.example.title, level: 1 })).toBeVisible()
  expect(screen.getByText(copy.quiz.intro.exampleSynthetic)).toBeVisible()
  expect(screen.getByText(copy.example.story)).toBeVisible()
  expect(container.querySelector('[data-report-charts] select')?.querySelectorAll('option')).toHaveLength(
    PROFILE_SCALE_COUNT,
  )
  expect(screen.getByRole('link', { name: locale === 'ru' ? 'К графикам' : 'View charts' }))
    .toHaveAttribute('href', '#quiz-result-radar')
  expect(container.querySelector('[data-horizon="chapter"] #result-practice')).toBeVisible()
  const choose = screen.getByRole('combobox', { name: copy.quiz.portionSummary.choose })
  expect(choose).toHaveValue('OBC')
  fireEvent.change(choose, { target: { value: 'PAR' } })
  expect(choose).toHaveValue('PAR')
  expect(screen.getByText(copy.profileDetails.dynamic)).toBeVisible()
  expect(screen.queryByText(copy.practiceBookmark.save)).toBeNull()
  const summaries = container.querySelectorAll('summary')
  expect(summaries).toHaveLength(3)
  expect(summaries[0]).toHaveTextContent(locale === 'ru' ? '47,1%' : '47.1%')
  expect(summaries[0]).toHaveTextContent(locale === 'ru' ? '14 ответов' : '14 answers')
  expect(summaries[1]).toHaveTextContent('0%')
  expect(summaries[2]).toHaveTextContent(copy.profileSections.noData)
  expect(screen.getByText(copy.example.INA)).not.toBeVisible()
  fireEvent.click(summaries[1]!)
  expect(screen.getByText(copy.example.INA)).toBeVisible()
  fireEvent.click(summaries[1]!)
  expect(screen.getByText(copy.example.INA)).not.toBeVisible()
  expect(screen.getByRole('link', { name: copy.example.test })).toHaveAttribute(
    'href',
    locale === 'ru' ? '/test' : '/en/test',
  )
})
