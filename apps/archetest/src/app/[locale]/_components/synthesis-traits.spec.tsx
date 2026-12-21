import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { readPracticeBookmark, resolvePracticeBookmark } from '../_lib/practice-bookmark'
import { CHARACTER_CODES, getLeadingCharacterTraits } from '../_lib/profile-sections'
import { getTraitReading } from '../_lib/synthesis-traits'
import { SynthesisTraitChapter, SynthesisTraits } from './synthesis-traits'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))

it.each(['ru', 'en'] as const)(
  'проверяет разбор по обе стороны границы минимального балла для всех черт (%s)',
  (lang) => {
    const examples = CHARACTER_CODES.map((code) => {
      const low = getTraitReading(code, 19.9, lang)
      expect(low?.index).toBeNull()
      expect(low?.parts?.every((part) => part.trim())).toBe(true)
      expect(getTraitReading(code, 20, lang)?.index).toBeGreaterThanOrEqual(0)
      return low?.parts?.[0]
    })
    expect(new Set(examples).size).toBe(CHARACTER_CODES.length)
  },
)

const scores = { PAR: 75, SZT: 73, HIS: 58, AVD: 43, ANT: 0, NAR: 12.5, DEP: 100, BOR: 0 }
const relevantCounts = { PAR: 16, SZT: 18, HIS: 21, AVD: 27, ANT: 15, NAR: 16, DEP: 3, BOR: 0 }
const radar = { data: [], title: '', color: '' }
const props = {
  ...getLeadingCharacterTraits(scores, relevantCounts),
  charts: { scores, relevantCounts, radar },
  onTrait: vi.fn(),
  onRadar: vi.fn(),
}

it('раскрывает шкалы после лидеров, ставит фокус на четвёртую и возвращает тройку', () => {
  const { container } = render(
    <NextIntlClientProvider locale="ru" messages={ru}>
      <SynthesisTraits {...props} />
    </NextIntlClientProvider>,
  )
  const rows = () =>
    Array.from(container.querySelectorAll('[data-trait-code]'), (el) => el.getAttribute('data-trait-code'))
  expect(rows()).toEqual(['PAR', 'SZT', 'HIS'])
  expect(screen.getByText(ru.quiz.portionSummary.close)).toBeVisible()
  const toggle = screen.getByRole('button', { name: /Показать все 10/ })
  fireEvent.click(toggle)
  expect(rows()).toHaveLength(10)
  expect(screen.getByRole('button', { name: /43%/ })).toHaveFocus()
  fireEvent.click(screen.getByRole('button', { name: /12,5%/ }))
  expect(props.onTrait).toHaveBeenCalledWith('NAR')
  fireEvent.click(toggle)
  expect(rows()).toHaveLength(3)
})

it.each(['ru', 'en'] as const)(
  'показывает смысл нуля и низкого балла и предварительный разбор по трём ответам (%s)',
  (locale) => {
    const onError = vi.fn()
    const chapter = (code: keyof typeof scores) => (
      <NextIntlClientProvider locale={locale} messages={locale === 'ru' ? ru : en} onError={onError}>
        <SynthesisTraitChapter {...props} code={code} />
      </NextIntlClientProvider>
    )
    const { rerender } = render(chapter('ANT'))
    expect(screen.getByText('0%')).toBeVisible()
    expect(screen.getByText(locale === 'ru' ? /не добавили баллов/ : /earned no points/)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /радаре|radar/ }))
    expect(props.onRadar).toHaveBeenCalledWith('ANT')
    rerender(chapter('NAR'))
    expect(screen.getByText(locale === 'ru' ? /похвал/ : /praise/)).toBeVisible()
    rerender(chapter('DEP'))
    expect(screen.getByText('100%')).toBeVisible()
    expect(screen.getByText(locale === 'ru' ? ru.quiz.portionSummary.few : en.quiz.portionSummary.few)).toBeVisible()
    expect(screen.getAllByRole('button').length).toBeGreaterThan(1)
    rerender(chapter('BOR'))
    expect(screen.queryByText('0%')).toBeNull()
    expect(screen.getByText(locale === 'ru' ? 'Нет данных' : 'No data')).toBeVisible()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(onError).not.toHaveBeenCalled()
  },
)

it('открывает отдельные разделы и сохраняет именно показанную практику', () => {
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={ru}>
        <SynthesisTraitChapter {...props} userId="reader" code="PAR" />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: /Что попробовать/ }))
  expect(screen.getByRole('button', { name: /Как это проявляется/ })).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(screen.getByRole('button', { name: ru.practiceBookmark.save }))
  const bookmark = resolvePracticeBookmark(readPracticeBookmark('reader'))
  expect(bookmark?.code).toBe('PAR')
  expect(screen.getByText(bookmark!.practice.text)).toBeVisible()
  expect(screen.getByText(ru.journey.evidence)).toBeVisible()
})

it('не дополняет тройку чертами с нулём или нехваткой ответов', () => {
  const charts = { scores, relevantCounts: { PAR: 7, ANT: 8, DEP: 3 }, radar }
  const { container } = render(
    <NextIntlClientProvider locale="ru" messages={ru}>
      <SynthesisTraits
        {...props}
        charts={charts}
        leaders={getLeadingCharacterTraits(scores, charts.relevantCounts).leaders}
      />
    </NextIntlClientProvider>,
  )
  expect(container.querySelectorAll('[data-trait-code]')).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: /Показать все/ }))
  expect(container.querySelectorAll('[data-trait-code]')).toHaveLength(CHARACTER_CODES.length)
})
