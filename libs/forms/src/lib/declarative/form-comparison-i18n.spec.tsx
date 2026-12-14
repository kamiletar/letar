import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { FormI18nProvider, type TranslateFunction } from '@letar/forms-react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormComparison } from './form-comparison'

function renderComparison(locale?: string, t?: TranslateFunction) {
  const comparison = (
    <>
      <FormComparison original={{ email: 'old@example.org' }} current={{ email: 'new@example.org' }} />
      <FormComparison original={{}} current={{}} onlyChanged />
    </>
  )

  render(
    <ChakraProvider value={defaultSystem}>
      {locale ? <FormI18nProvider locale={locale} t={t}>{comparison}</FormI18nProvider> : comparison}
    </ChakraProvider>,
  )
}

describe('Локализация FormComparison', () => {
  it.each([undefined, 'ru-RU'])('сохраняет русский текст при локали %s', (locale) => {
    renderComparison(locale)

    expect(screen.getByText('Было:')).toBeInTheDocument()
    expect(screen.getByText('Стало:')).toBeInTheDocument()
    expect(screen.getByText('Нет изменений')).toBeInTheDocument()
  })

  it('локализует английский текст и допускает частичный словарь приложения', () => {
    renderComparison('en-GB', (key) => key === 'forms.comparison.before' ? 'Previous value' : key)

    expect(screen.getByText('Previous value')).toBeInTheDocument()
    expect(screen.getByText('After:')).toBeInTheDocument()
    expect(screen.getByText('No changes')).toBeInTheDocument()
  })
})
