import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { getPersonalityType, type PersonalityTypeCode } from '../_data/personality-types'
import { CHARACTER_CODES, getPersonalCharacterTraits } from '../_lib/profile-sections'
import { CharacterPortrait } from './character-portrait'
import { useReadingNavigation } from './synthesis-navigation'
import { SynthesisTraitChapter } from './synthesis-traits'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))

type Values = Partial<Record<PersonalityTypeCode, number>>
function profile(scores: Values, relevantCounts: Values | null) {
  return {
    ...getPersonalCharacterTraits(scores, relevantCounts),
    charts: { scores, relevantCounts, radar: { data: [], title: '', color: '' } },
  }
}
function page(content: ReactNode, lang: 'ru' | 'en' = 'ru') {
  return (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={lang} messages={lang === 'ru' ? ru : en}>
        {content}
      </NextIntlClientProvider>
    </ChakraProvider>
  )
}

it('сохраняет десять осей, отличает разрыв от нуля и открывает выбранную черту', () => {
  const onTrait = vi.fn()
  const props = profile({ SZD: 82, HIS: 74, ANT: 0, BOR: 90 }, { SZD: 25, HIS: 26, ANT: 12, BOR: 0 })
  const { container } = render(page(<CharacterPortrait {...props} onTrait={onTrait} />))
  const plot = within(screen.getByRole('group', { name: 'Радар характера' }))
  expect(plot.getAllByRole('button')).toHaveLength(10)
  expect(plot.getByRole('button', { name: /Отшельник.*82%/ })).toHaveAttribute('aria-pressed', 'true')
  expect(container.querySelectorAll('[data-character-point]')).toHaveLength(3)
  expect(container.querySelector('[data-character-point="ANT"]')).toHaveAttribute('cx', '210')
  expect(container.querySelector('[data-character-point="BOR"]')).toBeNull()
  expect(screen.getByText('Отшельник и Солнце')).toBeVisible()
  fireEvent.click(plot.getByRole('button', { name: /Солнце/ }))
  fireEvent.click(screen.getByRole('button', { name: /Разобрать черту/ }))
  expect(onTrait).toHaveBeenCalledWith('HIS')
  fireEvent.click(plot.getByRole('button', { name: /Пламя.*Нет данных/ }))
  expect(screen.queryByRole('button', { name: /Разобрать черту/ })).toBeNull()
})

it('пересчитывает сочетание при изменении профиля, не делает выводов по пропускам и предварительным баллам', () => {
  const portrait = (scores: Values, counts: Values | null) =>
    page(
      <CharacterPortrait {...profile(scores, counts)} onTrait={vi.fn()} />,
      'en',
    )
  const scores = { SZD: 82, HIS: 74 }
  const { rerender } = render(portrait(scores, { SZD: 25, HIS: 26 }))
  expect(screen.getByText('Hermit and Sun')).toBeVisible()
  rerender(portrait(scores, { SZD: 25, HIS: 1 }))
  expect(screen.queryByText('Hermit and Sun')).toBeNull()
  rerender(portrait({ ...scores, HIS: 5 }, { SZD: 25, HIS: 26 }))
  expect(screen.queryByText('Hermit and Sun')).toBeNull()
  rerender(portrait({ HIS: 78 }, { HIS: 22 }))
  expect(screen.getByRole('button', { name: /Sun.*78%/ })).toHaveAttribute('aria-pressed', 'true')
  rerender(portrait(scores, null))
  expect(screen.queryByRole('button', { name: /Explore trait/ })).toBeNull()
})

it.each(['ru', 'en'] as const)('даёт каждой из десяти черт собственный пример, реплику и чтение (%s)', (lang) => {
  const chapter = (code: PersonalityTypeCode, score: number, count: number) =>
    page(
      <SynthesisTraitChapter
        key={code}
        {...profile({ [code]: score }, { [code]: count })}
        code={code}
        onRadar={vi.fn()}
      />,
      lang,
    )
  const { container, rerender } = render(chapter('SZD', 82, 25))
  const phrases = new Set<string>()
  const titles = new Set<string>()
  for (const code of CHARACTER_CODES) {
    rerender(chapter(code, 70, 22))
    const story = container.querySelector('.chapter-example')!
    titles.add(story.querySelector('h3')!.textContent!)
    expect(story.querySelectorAll('p.hz-copy').length).toBeGreaterThanOrEqual(3)
    const references = container.querySelector('.chapter-reading details')!
    expect(references).not.toHaveAttribute('open')
    expect(references.querySelectorAll('a').length).toBeGreaterThanOrEqual(2)
    expect(references.querySelector('a')?.href).toContain(lang === 'ru' ? 'msdmanuals.com/ru/' : 'msdmanuals.com/home/')
    const links = container.querySelectorAll('.chapter-reading a')
    for (const link of links) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\//)
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
    expect(screen.getByText(lang === 'ru' ? 'Что почитать' : 'Further reading')).toBeVisible()
    expect(container.querySelector('a[rel~="noreferrer"][href^="https://"]')).toBeTruthy()
    phrases.add(container.querySelector('blockquote')!.textContent!)
  }
  expect(phrases.size).toBe(10)
  expect(titles.size).toBe(10)
  rerender(chapter('SZD', 82, 25))
  expect(screen.getByText(/Гантрип|Guntrip/)).toBeInTheDocument()
  expect(container.querySelectorAll('.chapter-example blockquote')).toHaveLength(2)
  expect(screen.getByText(/Сьюзан Кейн|Susan Cain/)).toBeVisible()
  for (const [score, count] of [[0, 20], [15, 18], [100, 1], [98, 0]]) {
    rerender(chapter('SZD', score, count))
    expect(screen.queryByText(/Гантрип|Guntrip/)).toBeNull()
    expect(container.querySelector('blockquote')).toBeNull()
  }
})

it('при одном ответе оставляет чтение по запросу и не приписывает пример читателю', () => {
  render(page(<SynthesisTraitChapter {...profile({ SZD: 100 }, { SZD: 1 })} code="SZD" onRadar={vi.fn()} />))
  expect(screen.queryByText(/Гантрип/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Пример и книги об этой черте' }))
  expect(screen.getByText(/Сьюзан Кейн/)).toBeVisible()
  expect(screen.getByText(/общий пример/i)).toBeVisible()
})

it.each(['ru', 'en'] as const)('связывает радар с краткими портретами AT-264 и учитывает основания (%s)', (lang) => {
  const portrait = (code: PersonalityTypeCode, score: number, count: number) =>
    page(<CharacterPortrait {...profile({ [code]: score }, { [code]: count })} onTrait={vi.fn()} />, lang)
  const { container, rerender } = render(portrait('SZD', 80, 25))
  const preview = () => container.querySelector('#character-preview')!
  expect(preview()).toHaveTextContent(lang === 'ru' ? 'тихой прогулки вдвоём' : 'a quiet walk together')
  for (const code of CHARACTER_CODES) {
    const type = getPersonalityType(code)
    const text = lang === 'ru' ? type.whenHigh : type.whenHighEn
    rerender(portrait(code, 80, 25))
    expect(preview()).toHaveTextContent(text)
    for (const [score, count] of [[100, 1], [0, 22], [35, 22], [90, 0]]) {
      rerender(portrait(code, score, count))
      expect(preview()).not.toHaveTextContent(text)
    }
  }
})

it('не делает выводов о характере по одному ответу, а ноль поясняет отдельно', () => {
  const view = (score: number, count: number) =>
    page(<CharacterPortrait {...profile({ PAR: score }, { PAR: count })} onTrait={vi.fn()} />)
  const { rerender } = render(view(0, 18))
  expect(screen.getByText(/ответы не добавили баллов/i)).toBeVisible()
  rerender(view(94, 1))
  expect(screen.getByText(/ответов пока мало/i)).toBeVisible()
  expect(screen.queryByText(/ответы не добавили баллов/i)).toBeNull()
  expect(screen.getByText(/поставить или исключить диагноз/i)).toBeVisible()
})

it('выбирает шкалу из «Кроме характера» в том же переходе, даже без элемента с id оси', () => {
  function Navigation() {
    const { root, click, tab } = useReadingNavigation()
    return (
      <div ref={root} onClick={click}>
        <a href="#axis-INA">Внимание</a>
        <output>{tab}</output>
      </div>
    )
  }
  const before = window.location.href
  try {
    render(<Navigation />)
    expect(fireEvent.click(screen.getByRole('link', { name: 'Внимание' }))).toBe(false)
    expect(window.location.hash).toBe('#axis-INA')
    expect(screen.getByText('charts')).toBeVisible()
  } finally {
    window.history.replaceState(null, '', before)
  }
})
