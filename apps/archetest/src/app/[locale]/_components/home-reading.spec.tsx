import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { HomeReading } from './home-reading'

vi.mock('@/i18n/navigation', () => ({ Link: (props: ComponentProps<'a'>) => <a {...props} /> }))

it.each(['ru', 'en'] as const)('%s: серверный текст различает ноль и отсутствие данных', (locale) => {
  const messages = locale === 'ru' ? ru : en
  const view = (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <HomeReading />
      </NextIntlClientProvider>
    </ChakraProvider>
  )
  const html = renderToString(view)
  expect(html).toContain(messages.profileSections.noData)
  expect(html).toContain('0%')
  render(view)
  expect(screen.getByRole('heading', { name: messages.home.readingTitle, level: 2 })).toBeVisible()
  expect(screen.getByRole('link', { name: messages.methodology.title })).toHaveAttribute('href', '/methodology')
  expect(screen.getByRole('link', { name: messages.methodology.professional })).toHaveAttribute(
    'href',
    '/for-professionals',
  )
})
