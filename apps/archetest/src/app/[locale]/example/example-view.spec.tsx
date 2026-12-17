import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider, useLocale } from 'next-intl'
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { ExampleView } from './_components/example-view'

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={(useLocale() === 'en' ? '/en' : '') + href}>{children}</a>
  ),
}))

it.each(['ru', 'en'] as const)('%s: показывает три раскрытия и локализованный переход к тесту', (locale) => {
  const copy = locale === 'ru' ? ru : en
  const { container } = render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={copy}>
        <ExampleView />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  expect(screen.getByRole('heading', { name: copy.example.title, level: 1 })).toBeVisible()
  expect(screen.getByText(copy.quiz.intro.exampleSynthetic)).toBeVisible()
  expect(screen.getByText(copy.example.story)).toBeVisible()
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
