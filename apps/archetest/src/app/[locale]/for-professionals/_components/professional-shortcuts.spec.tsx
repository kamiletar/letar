import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import en from '../../../../../messages/en.json'
import ru from '../../../../../messages/ru.json'
import { ForProfessionalsView } from './for-professionals-view'

vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}))
vi.mock('@letar/ui', () => ({
  TouchLink: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}))
vi.mock(
  '../../_components/professional-lead-form',
  () => ({ ProfessionalLeadForm: () => <div data-testid="lead-form" /> }),
)

describe('переходы на странице специалиста', () => {
  it.each(['ru', 'en'] as const)('%s: ведут к заголовкам и показывают синтетический отчёт', (locale) => {
    const ruLocale = locale === 'ru'
    const messages = ruLocale ? ru : en
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ForProfessionalsView locale={locale} />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const links = within(
      screen.getByRole('navigation', { name: ruLocale ? 'Разделы для специалистов' : 'Professional guide sections' }),
    )
      .getAllByRole('link')
    const ids = ['read-profile', 'report-example', 'request-cabinet']
    expect(links.map((link) => link.getAttribute('href'))).toEqual(ids.map((id) => '#' + id))
    for (const id of ids) {
      expect(document.getElementById(id)).toHaveAttribute('tabindex', '-1')
    }
    const sample = screen.getByRole('table', { name: ruLocale ? 'Синтетические данные' : 'Synthetic data' })
    expect(within(sample).getAllByRole('row')).toHaveLength(4)
    expect(within(sample).getByText('0%', { exact: true })).toBeVisible()
    expect(within(sample).getByText(ruLocale ? 'Нет данных' : 'No data')).toBeVisible()
    expect(screen.getByTestId('lead-form')).toBeVisible()
  })
})
