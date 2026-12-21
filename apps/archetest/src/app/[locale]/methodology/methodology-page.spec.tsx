import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen, within } from '@testing-library/react'
import { createTranslator } from 'next-intl'
import type { ComponentProps } from 'react'
import { expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import MethodologyPage from './page'

vi.mock('next-intl/server', () => ({
  getTranslations: ({ locale, namespace }: { locale: string; namespace: 'methodology' }) =>
    createTranslator({ locale, namespace, messages: locale === 'ru' ? ru : en }),
  setRequestLocale: vi.fn(),
}))
vi.mock('@/i18n/navigation', () => ({ Link: (props: ComponentProps<'a'>) => <a {...props} /> }))

it.each(['ru', 'en'] as const)('%s: объясняет порцию, балл и границы на синтетическом примере', async (locale) => {
  const copy = locale === 'ru' ? ru : en
  const { container } = render(
    <ChakraProvider value={defaultSystem}>
      {await MethodologyPage({ params: Promise.resolve({ locale }) })}
    </ChakraProvider>,
  )
  const main = screen.getByRole('main')
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  expect(within(main).getByRole('heading', { name: copy.methodology.title, level: 1 })).toBeVisible()
  for (const name of [copy.methodology.one, copy.methodology.score, copy.methodology.limits]) {
    expect(screen.getByRole('heading', { name, level: 2 })).toBeVisible()
  }
  expect(container).toHaveTextContent(locale === 'ru' ? '47,1%' : '47.1%')
  expect(container).toHaveTextContent('0%')
  expect(container).toHaveTextContent(copy.profileSections.noData)
  expect(screen.getByRole('link', { name: copy.methodology.example })).toHaveAttribute('href', '/example')
  expect(container.querySelectorAll('details')).toHaveLength(7)
  expect(screen.getByText(copy.methodology.detail)).toBeVisible()
  expect(screen.getByText(copy.methodology.selection)).toBeInTheDocument()
  expect(screen.getByText(copy.methodology.trustA)).toBeVisible()
  expect(screen.getByRole('link', { name: copy.methodology.score })).toHaveAttribute('href', '#score')
  expect(container.querySelector('form')).toBeNull()
})
