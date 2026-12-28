import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import enMessages from '../../../../../messages/en.json'
import ruMessages from '../../../../../messages/ru.json'
import { PROFILE_SCALE_COUNT } from '../../_data/bank-stats'
import { ForProfessionalsView } from './for-professionals-view'

vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}))
vi.mock('@letar/ui', () => ({
  TouchLink: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}))
vi.mock('../../_components/professional-lead-form', () => ({ ProfessionalLeadForm: () => null }))

describe('Таблица соответствия шкал', () => {
  it.each(['ru', 'en'] as const)('%s: область доступна по Tab и сохраняет семантику таблицы', (locale) => {
    const messages = locale === 'ru' ? ruMessages : enMessages
    const labels = messages.forProfessionals.table
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ForProfessionalsView locale={locale} />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    const region = screen.getByRole('region', { name: labels.title })
    expect(region).toHaveAttribute('tabIndex', '0')
    expect(region).toHaveAttribute('aria-labelledby', screen.getByRole('heading', { name: labels.title }).id)
    act(() => region.focus())
    expect(region).toHaveFocus()
    const table = within(region).getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(PROFILE_SCALE_COUNT + 1)
    expect(within(table).getByRole('columnheader', { name: labels.cluster })).toBeVisible()
  })
})
