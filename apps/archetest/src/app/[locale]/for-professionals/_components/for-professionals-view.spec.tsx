import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import enMessages from '../../../../../messages/en.json'
import ruMessages from '../../../../../messages/ru.json'
import { PROFILE_SCALE_COUNT, TOTAL_QUESTIONS } from '../../_data/bank-stats'
import { EVERYDAY_SCALES } from '../../_data/personality-types'
import { ForProfessionalsView } from './for-professionals-view'

vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}))
// Баррель @letar/ui тянет next/* и в vitest не резолвится (приложение берёт его через paths Next)
vi.mock('@letar/ui', () => ({
  TouchLink: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}))
// Лид-форма — отдельный клиентский компонент со своим тестом, здесь не нужна
vi.mock('../../_components/professional-lead-form', () => ({ ProfessionalLeadForm: () => null }))

function renderView(locale: 'ru' | 'en') {
  const messages = locale === 'ru' ? ruMessages : enMessages
  const onError = vi.fn()
  const view = render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={messages} onError={onError}>
        <ForProfessionalsView locale={locale} />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  return { ...view, onError }
}

describe('ForProfessionalsView: строки из messages', () => {
  it.each(['ru', 'en'] as const)('%s: основной регион, один H1 и каноническая ссылка на главную', (locale) => {
    const copy = locale === 'ru' ? ruMessages : enMessages
    renderView(locale)
    const main = screen.getByRole('main')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(within(main).getByRole('heading', { name: copy.forProfessionals.heading, level: 1 })).toBeVisible()
    expect(within(main).getByRole('link', { name: `← ${copy.quiz.title}` })).toHaveAttribute(
      'href',
      locale === 'ru' ? '/' : '/en',
    )
  })

  it.each(['ru', 'en'] as const)('%s: пример различает балл, ноль и отсутствие данных', (locale) => {
    const { container } = renderView(locale)
    const heading = container.querySelector('#report-example')
    expect(heading).toBeVisible()
    const table = within(heading!.parentElement!).getByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    const data = rows.map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent))
    expect(data).toEqual([
      [locale === 'ru' ? '47,1%' : '47.1%', '14'],
      ['0%', '2'],
      [locale === 'ru' ? ruMessages.profileSections.noData : enMessages.profileSections.noData, '0'],
    ])
  })

  it.each(['ru', 'en'] as const)('%s: есть инструкция экспорта, смысл процентов и пять новых шкал', (locale) => {
    const { container } = renderView(locale)
    expect(container.textContent).toContain(locale === 'ru' ? 'Отчёт в PDF' : 'PDF report')
    expect(container.textContent).toContain(locale === 'ru' ? 'не процентиль' : 'not a percentile')
    expect(container.textContent).toContain('INA')
    expect(container.textContent).toContain('HYI')
    expect(container.textContent).toContain('AAX')
    expect(container.textContent).toContain('AAV')
    expect(container.textContent).toContain('HON')
    expect(container.textContent).not.toContain('Остальные 9 шкал')
    expect(container.textContent).not.toContain('которые разводят реактивную нестабильность')
  })
  it.each(['ru', 'en'] as const)('%s: ни одного отсутствующего ключа или ошибки ICU', (locale) => {
    const { onError, container } = renderView(locale)
    expect(onError).not.toHaveBeenCalled()
    expect(container.textContent).toContain(
      EVERYDAY_SCALES.map((scale) => locale === 'ru' ? scale.label : scale.labelEn).join(', '),
    )
    expect(container.textContent).not.toMatch(/экспериментальные шкалы|experimental scales/i)
    // Сырой ключ next-intl выводит как «forProfessionals.x.y»
    expect(container.textContent).not.toMatch(/forProfessionals\./)
  })

  it('RU: заголовки, подстановки чисел, списки, ссылка из t.rich', () => {
    renderView('ru')
    expect(screen.getByRole('heading', { name: 'Если вы психолог' })).toBeTruthy()
    expect(screen.getByText(new RegExp(`${TOTAL_QUESTIONS} вопросов, ${PROFILE_SCALE_COUNT} шкал`))).toBeTruthy()
    expect(screen.getByText(new RegExp(`Общий профиль включает ${PROFILE_SCALE_COUNT} шкал`)))
      .toBeTruthy()
    expect(screen.getByText('• Отстранённость — SZD, AVD, PAR')).toBeTruthy()
    expect(screen.getByText('• Личным заметкам о клиенте (видны только вам)')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'странице кабинета' }).getAttribute('href')).toBe('/cabinet')
    expect(screen.getByText('Hilbig et al., 2021 (ответ на критику)')).toBeTruthy()
  })

  it('EN: те же места на английском', () => {
    renderView('en')
    expect(screen.getByRole('heading', { name: 'For Clinicians' })).toBeTruthy()
    expect(screen.getByText(new RegExp(`${TOTAL_QUESTIONS} items, ${PROFILE_SCALE_COUNT} scales`))).toBeTruthy()
    expect(screen.getByText('• Detachment — SZD, AVD, PAR')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'cabinet page' }).getAttribute('href')).toBe('/cabinet')
    expect(screen.getByText('Hilbig et al., 2021 (reply)')).toBeTruthy()
  })
})
