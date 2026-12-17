import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import enMessages from '../../../../messages/en.json'
import ruMessages from '../../../../messages/ru.json'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { getPersonalityType, PERSONALITY_TYPES } from '../_data/personality-types'
import type { ScaleConfidence } from '../_lib/scoring-core'
import { ProfileDetails } from './profile-details'

vi.mock('@/app/_hooks/use-psychologist', () => ({ useShowClinicalNames: () => false }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, prefetch: _prefetch, ...props }: React.ComponentProps<'a'> & { prefetch?: boolean }) => (
    <a {...props}>{children}</a>
  ),
}))

const codes = PERSONALITY_TYPES.map((t) => t.code)
const fill = <T,>(v: T) => Object.fromEntries(codes.map((c) => [c, v])) as Record<PersonalityTypeCode, T>
// Три выраженные шкалы (топ-3 и взаимодействие), PAG ≥ 40 — модификатор, одна шкала с низкой точностью
const scores = { ...fill(10), PAR: 80, OBC: 70, SZD: 60, PAG: 45 }
const confidence: Record<PersonalityTypeCode, ScaleConfidence> = { ...fill<ScaleConfidence>('high'), SZD: 'low' }
const relevantCounts = fill(60)

function renderIn(
  locale: 'ru' | 'en',
  values = scores,
  counts: React.ComponentProps<typeof ProfileDetails>['relevantCounts'] = relevantCounts,
  scaleConfidence: typeof confidence | null = confidence,
  compact = false,
) {
  const onError = vi.fn()
  const view = render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={locale === 'ru' ? ruMessages : enMessages} onError={onError}>
        <ProfileDetails scores={values} confidence={scaleConfidence} relevantCounts={counts} compact={compact} />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  return { ...view, onError }
}

describe('ProfileDetails + DevelopmentalProfileCard: строки из messages', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each(['ru', 'en'] as const)('%s: переход открывает только практики нужной черты', async (locale) => {
    const ru = locale === 'ru'
    renderIn(locale, scores, relevantCounts, confidence, true)
    const card = screen.getByRole('heading', { name: /^2\./ }).closest('[data-trait-card]') as HTMLElement
    expect(card).toBeTruthy()
    const practice = within(card).getByRole('button', { name: ru ? 'К практике' : 'Go to practices' })
    const details = card.querySelector('details')!
    const trigger = details.querySelector('summary')!
    expect(details).not.toHaveAttribute('open')
    fireEvent.click(practice)
    expect(details).toHaveAttribute('open')
    expect(within(card).getByRole('heading', { name: ru ? 'Практики' : 'Practices' })).toHaveFocus()
    expect(document.querySelectorAll('[data-trait-card] details[open]')).toHaveLength(1)
    fireEvent.click(trigger)
    expect(details).not.toHaveAttribute('open')
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it.each(['ru', 'en'] as const)(
    '%s: одинаково показывает доли в карточке и строках, с раскрытием метода',
    (locale) => {
      const values = { ...fill(0), PAR: 47.1, MAC: 47.123, SAD: 0 }
      const counts = { PAR: 45, MAC: 6, SAD: 2, NAR: 0 }
      const { container } = renderIn(locale, values, counts, null)
      const score = locale === 'ru' ? '47,1%' : '47.1%'
      expect(screen.getAllByText(score, { exact: true })).toHaveLength(2)
      expect(container.querySelector('[data-profile-scale="SAD"]')).toHaveTextContent('0%')
      expect(container.querySelector('[data-profile-scale="NAR"]')).toHaveTextContent(
        locale === 'ru' ? 'Нет данных' : 'No data',
      )
      expect(screen.getByText(locale === 'ru' ? /это доля возможных баллов/i : /share of the possible points/i))
        .toBeVisible()
      const summary = screen.getByText(locale === 'ru' ? 'Как считается' : 'How it is calculated')
      expect(summary.closest('details')).not.toHaveAttribute('open')
      fireEvent.click(summary)
      expect(summary.closest('details')).toHaveAttribute('open')
      const example = container.querySelector('[data-score-coverage-example]')!
      expect(example).toHaveAttribute('data-print-hide')
      expect(example).toHaveTextContent(locale === 'ru' ? '50% · ответов: 3' : '50% · answers: 3')
      expect(example).toHaveTextContent(locale === 'ru' ? '50% · ответов: 12' : '50% · answers: 12')
      expect(example.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2)
    },
  )

  it.each(['ru', 'en'] as const)('%s: ноль остаётся в таблице и не становится ведущей чертой', (locale) => {
    const { container } = renderIn(locale, fill(0), { PAR: 9 }, null)
    expect(container.querySelector('[data-profile-scale="PAR"]')).toHaveTextContent('0%')
    expect(container.querySelector('[data-trait-card]')).toBeNull()
    expect(container.querySelector('#report-practices')).toBeNull()
  })

  it.each(['ru', 'en'] as const)('%s: оставляет 100% с одним ответом только в измеренных строках', (locale) => {
    const values = { ...fill(0), SZD: 100 }
    const counts = { SZD: 1 }
    const messages = locale === 'ru' ? ruMessages : enMessages
    const { container } = renderIn(locale, values, counts, null)
    expect(screen.queryAllByRole('heading', { name: /^\d+\./ })).toHaveLength(0)
    expect(screen.queryByText(messages.profileDetails.dynamic, { exact: true })).not.toBeInTheDocument()
    expect(container.querySelector('[data-profile-scale="SZD"]')).toHaveTextContent('100%')
    expect(
      screen.getByText(
        locale === 'ru' ? 'Для описания черт пока мало данных' : 'There is too little data to describe your traits',
      ),
    )
      .toBeInTheDocument()
  })

  it.each(['ru', 'en'] as const)('%s: выбирает 1, 2 или 3 подтверждённые черты до расчёта мест', (locale) => {
    const messages = locale === 'ru' ? ruMessages : enMessages
    const values = { ...fill(0), SZD: 100, PAR: 80, OBC: 80, DEP: 60 }
    const { unmount } = renderIn(locale, values, { SZD: 1, PAR: 15 }, null)
    expect(screen.getAllByRole('heading', { name: /^\d+\./ })).toHaveLength(1)
    expect(screen.queryByText(messages.profileDetails.dynamic, { exact: true })).not.toBeInTheDocument()
    unmount()

    const two = renderIn(locale, values, { SZD: 1, PAR: 15, OBC: 8 }, null)
    expect(screen.getAllByRole('heading', { name: /^\d+\./ })).toHaveLength(2)
    expect(screen.getByText(messages.profileDetails.dynamic, { exact: true })).toBeInTheDocument()
    expect(screen.getByText(messages.profileDetails.tiedNote)).toBeInTheDocument()
    expect(screen.getByText(locale === 'ru' ? 'Ответов: 8' : 'Answers: 8')).toBeInTheDocument()
    expect(screen.getAllByText(/Низкая точность|Low accuracy/).length).toBeGreaterThan(0)
    two.unmount()

    renderIn(locale, values, { SZD: 1, PAR: 15, OBC: 8, DEP: 12 }, null)
    const dependency = getPersonalityType('DEP')
    expect(
      screen.getByRole('heading', {
        name: `3. ${locale === 'ru' ? dependency.label : dependency.labelEn} ${
          locale === 'ru' ? dependency.archetype.toLowerCase() : dependency.archetypeEn
        }`,
      }),
    ).toBeInTheDocument()
  })

  it.each(['ru', 'en'] as const)('%s: неизвестное покрытие не даёт места даже с высокой точностью', (locale) => {
    renderIn(locale, scores, null)
    expect(screen.queryAllByRole('heading', { name: /^\d+\./ })).toHaveLength(0)
  })

  it.each(['ru', 'en'] as const)('%s: полные названия и нейтральные определения при неизвестном покрытии', (locale) => {
    const messages = locale === 'ru' ? ruMessages : enMessages
    const { container } = renderIn(locale, { ...scores, BOR: 52, HIS: 13 }, null)
    const flame = container.querySelector('[data-profile-scale="BOR"]')!
    const sun = container.querySelector('[data-profile-scale="HIS"]')!
    expect(flame).toHaveTextContent(locale === 'ru' ? 'Эмоциональное пламя' : 'Mercurial Flame')
    expect(sun).toHaveTextContent(locale === 'ru' ? 'Артистичное солнце' : 'Dramatic Sun')
    expect(flame).toHaveTextContent(messages.profileSections.characterDescriptions.BOR)
    expect(sun).toHaveTextContent(messages.profileSections.characterDescriptions.HIS)
    expect(flame).toHaveTextContent(messages.profileSections.unknown)
    expect(flame.querySelector('summary')).toHaveAccessibleName(
      locale === 'ru' ? 'Как читать балл по шкале «Эмоциональное пламя»' : 'How to read the score for Mercurial Flame',
    )
    expect(flame.querySelector('a')).toHaveAttribute('href', '/archetypes/bor')
  })

  it.each(['ru', 'en'] as const)('%s: характер, нейроотличия и триады в отдельном порядке', (locale) => {
    const values = { ...fill(0), PAR: 60, INA: 0, HYI: 99, ASD: 100, HON: 100, HUM: 40, KAN: 0, MAC: 100, SAD: 100 }
    const counts = { ...fill(0), PAR: 15, INA: 3, ASD: 7, HON: 20, HUM: 60, KAN: 2, MAC: 15, SAD: 9 }
    const { container, onError } = renderIn(locale, values, counts, null)
    const sections = [...container.querySelectorAll('[data-profile-section]')]
    expect(sections.map((section) => section.getAttribute('data-profile-section'))).toEqual([
      'character',
      'neurodivergence',
      'triads',
    ])
    expect(sections[0].querySelector('[data-profile-scale="SZD"]')).not.toBeNull()
    expect(within(sections[0]).queryByText('100%', { exact: true })).not.toBeInTheDocument()
    expect(sections[0].textContent).not.toContain('99%')
    const neuro = sections[1]
    expect([...neuro.querySelectorAll('[data-profile-scale]')].map((scale) => scale.getAttribute('data-profile-scale')))
      .toEqual(['INA', 'HYI', 'ASD'])
    expect(neuro.querySelector('[data-profile-scale="INA"]')?.textContent).toContain('0%')
    expect(neuro.querySelector('[data-profile-scale="INA"]')?.textContent)
      .toContain(locale === 'ru' ? 'Недостаточно данных' : 'Insufficient data')
    expect(neuro.querySelector('[data-profile-scale="HYI"]')?.textContent).toContain(
      locale === 'ru' ? 'Нет данных' : 'No data',
    )
    expect(neuro.textContent).toContain('AuDHD')
    const messages = locale === 'ru' ? ruMessages : enMessages
    expect(within(neuro).getByRole('link', { name: messages.profileSections.audhdSource })).toHaveAttribute(
      'href',
      expect.stringContaining('lens.monash.edu'),
    )
    const triads = [...sections[2].querySelectorAll('[data-profile-scale]')]
    expect(triads.map((row) => row.getAttribute('data-profile-scale')))
      .toEqual(['MAC', 'SAD', 'HUM', 'KAN', 'FAI', 'NAR', 'ANT', 'MAS'])
    expect(triads[0].textContent).toContain('100%')
    expect(triads[3].textContent).toContain('0%')
    expect(triads[3].textContent).toContain(locale === 'ru' ? 'Недостаточно данных' : 'Insufficient data')
    for (const row of triads) {
      const messages = locale === 'ru' ? ruMessages : enMessages
      const code = row.getAttribute('data-profile-scale') as keyof typeof messages.profileSections.triadDescriptions
      expect(row.textContent).toContain(messages.profileSections.triadDescriptions[code])
    }
    expect(onError).not.toHaveBeenCalled()
  })

  it.each(['ru', 'en'] as const)('%s: сортирует внутри группы по баллу и сохраняет порядок равных', (locale) => {
    const values = { ...fill(0), PAR: 13.1, HIS: 17.5, BOR: 27.2, OBC: 7.2, DEP: 7.2, NAR: 99, HYI: 35 }
    const counts = { PAR: 3, HIS: 3, BOR: 2, OBC: 3, DEP: 1, AVD: 1, SZD: 0, INA: 2, HYI: 3 }
    const { container } = renderIn(locale, values, counts, null)
    const orderedCodes = (section: string) =>
      Array.from(container.querySelectorAll(`[data-profile-section="${section}"] [data-profile-scale]`))
        .map((row) => row.getAttribute('data-profile-scale'))
    expect(orderedCodes('character')).toEqual(['BOR', 'HIS', 'PAR', 'DEP', 'OBC', 'AVD', 'SZD'])
    expect(orderedCodes('neurodivergence')).toEqual(['HYI', 'INA', 'ASD'])
  })

  it.each(['ru', 'en'] as const)('%s: полоса только при измерении, значение озвучивается текстом', (locale) => {
    const values = { ...fill(0), MAC: 47.1, SAD: 0, HUM: 100 }
    const { container } = renderIn(locale, values, { MAC: 5, SAD: 2, HUM: 9, KAN: 0 }, null)
    for (
      const [code, label] of [
        ['MAC', locale === 'ru' ? '47,1%' : '47.1%'],
        ['SAD', '0%'],
        ['HUM', '100%'],
      ]
    ) {
      const row = container.querySelector(`[data-profile-scale="${code}"]`)!
      expect(row.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
      expect(within(row as HTMLElement).getAllByText(label, { exact: true })).toHaveLength(1)
    }
    expect(container.querySelector('[data-profile-scale="KAN"] [aria-hidden="true"]')).toBeNull()
  })
  it.each(['ru', 'en'] as const)('%s: без MISSING_MESSAGE и сырых ключей', (locale) => {
    const { onError, container } = renderIn(locale)
    expect(onError).not.toHaveBeenCalled()
    expect(container.textContent).not.toMatch(/(profileDetails|developmentalCard)\.\w/)
  })

  it('RU: заголовок, подпись точности, модификатор — поля данных на русском', () => {
    renderIn('ru')
    const pag = getPersonalityType('PAG')!
    expect(screen.getByRole('heading', { name: 'Ваши ведущие черты' })).toBeTruthy()
    expect(screen.getAllByText(/Низкая точность/).length).toBeGreaterThan(0)
    // регрессия склейки переменных: в RU-заголовок модификатора должно идти русское название
    expect(
      screen.getByRole('heading', { name: `Когда проявляется черта «${pag.label} ${pag.archetype.toLowerCase()}»` }),
    ).toBeTruthy()
    expect(screen.getAllByRole('heading', { name: 'Суперсила' }).length).toBe(3)
  })

  it('EN: те же места — английские поля данных', () => {
    renderIn('en')
    const pag = getPersonalityType('PAG')!
    expect(screen.getByRole('heading', { name: 'Your leading traits' })).toBeTruthy()
    expect(screen.getAllByText(/Low accuracy/).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: `When the ${pag.labelEn} ${pag.archetypeEn} trait is pronounced` }))
      .toBeTruthy()
    expect(screen.getAllByRole('heading', { name: 'Superpower' }).length).toBe(3)
  })
})
