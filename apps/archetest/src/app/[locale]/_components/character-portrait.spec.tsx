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
import { PersonalNotes, PortraitBook } from './portrait-book'
import { PortraitCard } from './portrait-card'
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
    expect(references.querySelectorAll('a').length).toBeGreaterThanOrEqual(3)
    expect(references.querySelector('[data-beck]')).toHaveTextContent(lang === 'ru' ? 'Бек' : 'Beck')
    expect(references.querySelector('[data-beck]')).toHaveTextContent(
      String(
        ({ PAR: 12, SZD: 12, SZT: 12, DEP: 8, AVD: 9, OBC: 10, NAR: 14, HIS: 15, ANT: 16, BOR: 17 } as Record<
          string,
          number
        >)[code],
      ),
    )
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

it.each(['ru', 'en'] as const)('отделяет образ и три вымышленные сцены от вывода по ответам (%s)', (lang) => {
  const renderRole = (code: PersonalityTypeCode, n = 24) =>
    page(
      <SynthesisTraitChapter key={code} {...profile({ [code]: 81 }, { [code]: n })} code={code} onRadar={vi.fn()} />,
      lang,
    )
  const { container, rerender } = render(renderRole('PAR'))
  const stories = new Set<string>()
  const signs = new Set<string>()
  for (const code of CHARACTER_CODES) {
    rerender(renderRole(code))
    const role = container.querySelector('[data-portrait-role]')!
    expect(role).toHaveTextContent(lang === 'ru' ? 'Что во мне не нужно исправлять' : 'What I can keep as it is')
    expect(role.querySelectorAll('dt')).toHaveLength(6)
    expect(role.querySelectorAll('[data-misreading]')).toHaveLength(2)
    signs.add(role.querySelector('svg path[data-emblem]')!.getAttribute('d')!)
    for (const story of role.querySelectorAll('[data-vignette]')) { stories.add(story.textContent!) }
  }
  expect(stories.size).toBe(30)
  expect(signs.size).toBe(10)
  rerender(renderRole('SZD', 1))
  expect(container.querySelector('[data-portrait-role]')).toBeNull()
})

it.each(['ru', 'en'] as const)('даёт всем 45 сочетаниям свой вопрос, допускает смену второй черты (%s)', (lang) => {
  const renderPair = (a: PersonalityTypeCode, b: PersonalityTypeCode) =>
    page(<CharacterPortrait {...profile({ [a]: 80, [b]: 66 }, { [a]: 20, [b]: 21 })} onTrait={vi.fn()} />, lang)
  const { container, rerender } = render(renderPair('PAR', 'SZD'))
  const questions = new Set<string>()
  for (const [index, code] of CHARACTER_CODES.entries()) {
    for (const second of CHARACTER_CODES.slice(index + 1)) {
      rerender(renderPair(code, second))
      const text = container.querySelector('[data-pair-question]')?.textContent
      expect(text).toMatch(/\?/)
      questions.add(text!)
    }
  }
  expect(questions.size).toBe(45)
  rerender(
    page(
      <CharacterPortrait
        {...profile({ SZD: 84, HIS: 82, PAR: 69, AVD: 62, BOR: 98 }, { SZD: 20, HIS: 20, PAR: 20, AVD: 20, BOR: 1 })}
        onTrait={vi.fn()}
      />,
      lang,
    ),
  )
  const select = container.querySelector('select')!
  expect([...select.options].map((o) => o.value)).not.toContain('BOR')
  fireEvent.change(select, { target: { value: 'AVD' } })
  expect(container.querySelector('[data-pair-question]')).toHaveTextContent(
    lang === 'ru' ? 'уйти в любой момент' : 'leave at any time',
  )
})

it('хранит отклики отдельно от карточки, сбрасывает черновик при смене владельца', () => {
  const view = (owner: string) =>
    page(
      <PortraitBook key={owner}>
        <ResponseFixture />
        <PersonalNotes />
        <PortraitCard />
      </PortraitBook>,
    )
  function ResponseFixture() {
    return <SynthesisTraitChapter {...profile({ SZD: 80 }, { SZD: 25 })} code="SZD" onRadar={vi.fn()} />
  }
  const { container, rerender } = render(view('guest'))
  const role = container.querySelector<HTMLElement>('[data-portrait-role]')!
  const card = container.querySelector<HTMLElement>('#guide-card')!
  fireEvent.click(role.querySelector('summary')!)
  const row = within(role.querySelector<HTMLElement>('dd')!)
  const yes = row.getByRole('button', { name: 'Узнаю себя' })
  fireEvent.click(yes)
  expect(yes).toHaveAttribute('aria-pressed', 'true')
  expect(container.querySelector('[data-portrait-notes]')).toHaveTextContent('долго работать')
  expect(card.querySelector('textarea')).toBeNull()
  expect(card.querySelector('[data-card-preview]')).toBeNull()
  fireEvent.click(yes)
  expect(container.querySelector('[data-portrait-notes]')).toBeNull()
  fireEvent.click(row.getByRole('button', { name: 'Отчасти' }))
  fireEvent.click(row.getByRole('button', { name: 'В карточку' }))
  const custom = within(card).getByRole('button', { name: 'Написать свою фразу' })
  for (let i = 0; i < 3; i++) { fireEvent.click(custom) }
  expect(custom).not.toBeInTheDocument()
  expect(card.querySelectorAll('textarea')).toHaveLength(4)
  fireEvent.change(card.querySelectorAll('textarea')[2], { target: { value: '  Своя  строка   ' } })
  const preview = card.querySelector('[data-card-preview]')!
  expect(preview).toHaveTextContent('Своя строка')
  fireEvent.click(within(card).getByRole('button', { name: 'Убрать фразу 1' }))
  expect(preview).not.toHaveTextContent('долго работать')
  expect(container.querySelector('[data-portrait-notes]')).toHaveTextContent('долго работать')
  rerender(view('owner'))
  expect(container.querySelector('[data-portrait-notes]')).toBeNull()
  expect(container.querySelector('#guide-card textarea')).toBeNull()
  expect(container).not.toHaveTextContent('Своя строка')
})
