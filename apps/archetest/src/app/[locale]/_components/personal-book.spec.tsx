import { fireEvent, render } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { expect, it } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { getExperience } from '../_data/experience-chapters'
import type { ScaleCode } from '../_data/personality-types'
import { topics } from '../_lib/experience-topics'
import { buildPersonalBook } from '../_lib/personal-book'
import { CHARACTER_CODES } from '../_lib/profile-sections'
import { BookOverview, PageEnd } from './personal-book'
import { PortraitBook, RolePages } from './portrait-book'
import { PortraitCard } from './portrait-card'
import { ReadingLibrary } from './reading-library'

const scores = { SZD: 82, HIS: 69, INA: 76, ALX: 64, ASD: 70, DPR: 90, AAX: 70, RES_PHYS: 80 }
const counts = { SZD: 21, HIS: 17, INA: 9, ALX: 18, ASD: 24, DPR: 42, AAX: 10, RES_PHYS: 10 }
it('предварительные шкалы, состояния и пропуски не создают игровые роли', () => {
  const model = buildPersonalBook(scores, counts)
  expect(model.roles).toEqual(['SZD', 'HIS'])
  expect(model.strong).toContain('ALX')
  expect(model.strong).not.toContain('INA')
  expect(model.tentative).toContain('INA')
  expect(buildPersonalBook(scores, null).strong).toEqual([])
  expect(buildPersonalBook(scores, { ...counts, SZD: 0, HIS: 3 }).roles).toEqual([])
  expect(buildPersonalBook({ SZD: 0, HIS: 39 }, counts).roles).toEqual([])
  expect(buildPersonalBook(scores, counts, { SZD: 'insufficient' }).roles).toEqual(['HIS'])
})
it.each(['ru', 'en'] as const)('все роли, короткие фразы и темы доступны на %s', (lang) => {
  const wrap = (child: React.ReactNode) => (
    <NextIntlClientProvider locale={lang} messages={lang === 'ru' ? ru : en}>
      <PortraitBook>
        {child}
        <PortraitCard />
      </PortraitBook>
    </NextIntlClientProvider>
  )
  const { container, rerender } = render(wrap(null))
  for (const code of CHARACTER_CODES) {
    rerender(wrap(<RolePages code={code} />))
    expect(container.querySelectorAll('[data-short]')).toHaveLength(3)
  }
  const action = container.querySelector('[data-short]')!
  fireEvent.click(action.querySelector('summary')!)
  const field = action.querySelector('textarea')!
  fireEvent.change(field, { target: { value: 'My own words' } })
  fireEvent.click(action.querySelector('button')!)
  expect(container.querySelector('#guide-card textarea')).toHaveValue('My own words')
  const required: ScaleCode[] = [
    'ALX',
    'AAX',
    'AAV',
    'PAG',
    'DIR',
    'HON',
    'SAD',
    'MAS',
    'RES_PHYS',
    'RES_AFF',
    'SPEC_INT',
  ]
  for (const key of required) {
    const topic = topics.find((t) => t.codes.some((c) => c === key))!
    const chapter = getExperience(topic.id, lang)
    expect(chapter.sources.length).toBeGreaterThanOrEqual(2)
    expect(chapter.book.url).toMatch(/^https:/)
    expect(chapter.scenes).toHaveLength(3)
  }
})
it('оглавление, отметки и карточка меняются вместе с владельцем', () => {
  const view = (key: string) => (
    <NextIntlClientProvider locale="ru" messages={ru}>
      <PortraitBook key={key} page="reading-feelings">
        <BookOverview model={buildPersonalBook(scores, counts)} />
        <PageEnd id="reading-feelings" />
      </PortraitBook>
    </NextIntlClientProvider>
  )
  const { container, rerender, getByRole } = render(view('a'))
  expect(container.querySelector('[data-role-card]')).toHaveTextContent('Отшельник')
  expect(container.querySelector('[data-role-card]')).not.toHaveTextContent(/82%|ALX|ДПР|СДВГ|РАС\b/)
  fireEvent.click(getByRole('button', { name: 'Отметить прочитанным' }))
  expect(container.querySelector('[data-toc]')).toHaveTextContent('Прочитано')
  rerender(view('b'))
  expect(getByRole('button', { name: 'Отметить прочитанным' })).toBeInTheDocument()
})
it('стартовая полка предлагает три разные книги и не назначает темы без данных', () => {
  const view = (hasData: boolean) => (
    <NextIntlClientProvider locale="en" messages={en}>
      <ReadingLibrary model={buildPersonalBook(scores, hasData ? counts : null)} />
    </NextIntlClientProvider>
  )
  const { container, rerender } = render(view(true))
  const urls = () =>
    Array.from(container.querySelectorAll<HTMLAnchorElement>('[data-starters] a[target]'), (link) => link.href)
  expect(new Set(urls()).size).toBe(3)
  expect(urls()[0]).toContain('quiet')
  rerender(view(false))
  expect(urls()).toHaveLength(0)
  expect(container).toHaveTextContent('McWilliams')
})
