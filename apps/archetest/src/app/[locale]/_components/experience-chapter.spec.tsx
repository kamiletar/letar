import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { type ScaleCode } from '../_data/personality-types'
import { getPersonalCharacterTraits } from '../_lib/profile-sections'
import { BeyondCharacter } from './character-portrait'
import { ExperienceChapter } from './experience-chapter'
import { PortraitBook } from './portrait-book'
import { ReportStateScales } from './report-state-scales'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))

type Values = Partial<Record<ScaleCode, number>>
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

it.each(['ru', 'en'] as const)('дополнительные главы охватывают 11 шкал и не предлагают диагноз (%s)', (lang) => {
  const { container, rerender } = render(page(null, lang))
  for (
    const theme of [
      'feelings',
      'closeness',
      'protest',
      'candour',
      'resonance',
      'interests',
      'fairness',
      'limits',
      'body',
    ] as const
  ) {
    rerender(page(
      <PortraitBook>
        <ExperienceChapter
          theme={theme}
          {...profile({ RES_PHYS: 0, RES_AFF: 37, SPEC_INT: 54, ALX: 0, AAX: 77, AAV: 0 }, {
            RES_PHYS: 10,
            RES_AFF: 15,
            SPEC_INT: 11,
            ALX: 22,
            AAX: 9,
            AAV: 10,
          })}
        />
      </PortraitBook>,
      lang,
    ))
    expect(container.querySelectorAll('[data-short]')).toHaveLength(3)
    expect(container.querySelectorAll('[data-vignette]')).toHaveLength(3)
    expect(container.querySelectorAll('.chapter-reading a').length).toBeGreaterThanOrEqual(3)
    expect(container.querySelector('[data-emblem]')).toBeInTheDocument()
    if (['body', 'resonance', 'interests'].includes(theme)) {
      expect(container.querySelector('a[href^="#axis-"]')).toBeInTheDocument()
      expect(container).toHaveTextContent(
        theme === 'body' ? 'RES_PHYS · 0%' : theme === 'resonance' ? 'RES_AFF · 37%' : 'SPEC_INT · 54%',
      )
      expect(container).not.toHaveTextContent(/эксперимент|experimental/i)
    }
    if (theme === 'closeness') {
      expect(container).toHaveTextContent('AAV · 0%')
      expect(container).toHaveTextContent(lang === 'ru' ? 'предварительно' : 'preliminary')
    }
  }
})

const scores = { INA: 52, HYI: 0, ASD: 79, BAR: 63, DPR: 24 }
const counts = { INA: 9, HYI: 8, ASD: 21, BAR: 37, DPR: 51 }
const themes = ['focus', 'senses', 'rhythm', 'energy', 'interest'] as const

it.each(['ru', 'en'] as const)('пять глав открываются по выбору читателя, без отбора по баллам (%s)', (lang) => {
  const { container, rerender } = render(page(<BeyondCharacter {...profile({}, null)} />, lang))
  for (const theme of themes) {
    expect(container.querySelector('a[href="#reading-' + theme + '"]')).toBeInTheDocument()
  }
  expect(container.querySelector('[data-vignette]')).toBeNull()
  const books = new Set<string>()
  const scenes = new Set<string>()
  for (const theme of themes) {
    rerender(page(
      <PortraitBook>
        <ExperienceChapter theme={theme} {...profile(scores, counts)} />
      </PortraitBook>,
      lang,
    ))
    expect(container.querySelector('[data-emblem]')).toBeInTheDocument()
    expect(container.querySelectorAll('dd')).toHaveLength(6)
    expect(container.querySelectorAll('[data-misreading]')).toHaveLength(2)
    expect(container.querySelectorAll('blockquote')).toHaveLength(2)
    expect(container.querySelectorAll('[data-vignette]')).toHaveLength(3)
    for (const scene of container.querySelectorAll('[data-vignette] .hz-quote')) { scenes.add(scene.textContent!) }
    const links = container.querySelectorAll<HTMLAnchorElement>('.chapter-reading a')
    expect(links.length).toBeGreaterThanOrEqual(3)
    books.add(links[0].href)
    for (const link of links) {
      expect(link.protocol).toBe('https:')
      expect(link.rel).toContain('noreferrer')
    }
    expect(container).not.toHaveTextContent(/RPG|Образ в ролевой игре|Что во мне не нужно исправлять/)
    expect(container).toHaveTextContent(lang === 'ru' ? 'диагноз' : 'diagnos')
    expect(container.querySelector('[data-urgent]') !== null).toBe(['energy', 'interest'].includes(theme))
  }
  expect(books.size).toBe(5)
  expect(scenes.size).toBe(15)
})
it('РАССДВГ оставляет три отдельных значения, отличает ноль от пропуска и не повышает уверенность', () => {
  const view = (c: Values | null) => page(<ExperienceChapter theme="rhythm" {...profile(scores, c)} />)
  const { container, rerender } = render(view(counts))
  expect(container.textContent?.match(/\d+%/g)).toEqual(['52%', '0%', '79%'])
  expect(screen.getAllByText(/предварительно/i)).toHaveLength(2)
  expect(container.querySelectorAll('a[href^="#axis-"]')).toHaveLength(3)
  rerender(view({ ...counts, ASD: 0 }))
  expect(container).not.toHaveTextContent('79%')
  expect(container.querySelector('a[href="#axis-ASD"]')).toBeNull()
  rerender(view(null))
  expect(container).not.toHaveTextContent(/\d+%/)
  expect(container.querySelectorAll('a[href^="#axis-"]')).toHaveLength(0)
  expect(container.querySelectorAll('[data-vignette]')).toHaveLength(3)
})

it.each(['ru', 'en'] as const)(
  'различает шесть шкал триад, дополнительные оси и повторное использование NAR/ANT (%s)',
  (lang) => {
    const props = profile({ HUM: 0, KAN: 72, FAI: 85, MAC: 65, NAR: 77, ANT: 41, SAD: 88, MAS: 91 }, {
      HUM: 20,
      KAN: 25,
      FAI: 0,
      MAC: 1,
      NAR: 25,
      ANT: 37,
      SAD: 16,
      MAS: 22,
    })
    const view = (theme: 'light' | 'dark') =>
      page(
        <PortraitBook>
          <ExperienceChapter {...props} theme={theme} />
        </PortraitBook>,
        lang,
      )
    const { container, rerender } = render(view('light'))
    expect(container.textContent?.match(/\d+%/g)).toEqual(['0%', '72%'])
    expect(container).toHaveTextContent('FAI')
    expect(container.querySelectorAll('a[href^="#axis-"]')).toHaveLength(2)
    for (const theme of ['light', 'dark'] as const) {
      rerender(view(theme))
      expect(container.querySelectorAll('[data-triad-part]')).toHaveLength(3)
      expect(container.querySelectorAll('[data-vignette]')).toHaveLength(3)
      expect(container.querySelectorAll('[data-misreading]')).toHaveLength(2)
      expect(container.querySelectorAll('.chapter-reading a').length).toBeGreaterThanOrEqual(3)
      expect(container.querySelector('a[href="#report-hexagram"]')).toBeInTheDocument()
      expect(container.querySelector('[data-urgent]')).toBeNull()
      expect(container.querySelector('a[href="#reading-' + (theme === 'light' ? 'dark' : 'light') + '"]'))
        .toBeInTheDocument()
      expect(container).not.toHaveTextContent(/88%|91%/)
      expect(within(container).getAllByRole('blockquote')).toHaveLength(2)
    }
    expect(container.textContent?.match(/\d+%/g)).toEqual(['65%', '77%', '41%'])
    expect(container).toHaveTextContent('PSY')
    expect(container).toHaveTextContent('ANT')
    expect(screen.getAllByText(/предварительно|preliminary/i)).toHaveLength(1)
  },
)

it('из блока состояний ведёт в главу только выбранной шкалы', () => {
  const view = (selectedCode: string) =>
    page(
      <ReportStateScales
        title="Состояния"
        hasComparison={false}
        selectedCode={selectedCode}
        onSelect={vi.fn()}
        onRead={(code) => <a href={'#axis-' + code}>{code}</a>}
        scales={[{ code: 'BAR', label: 'Подъём', value: 35, comparison: null }, {
          code: 'DPR',
          label: 'Спад',
          value: 56,
          comparison: null,
        }]}
      />,
    )
  const { rerender } = render(view('BAR'))
  expect(screen.getByRole('link')).toHaveTextContent('BAR')
  rerender(view('DPR'))
  expect(screen.getByRole('link')).toHaveTextContent('DPR')
})
