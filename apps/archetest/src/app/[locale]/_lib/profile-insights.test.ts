import { describe, expect, it } from 'vitest'
import { ALL_SCALE_CODES } from '../_data/personality-types'
import { buildGuideProfile, type GuideProfileInput } from './guide-profile'
import { buildProfileInsights, type ProfileInsight } from './profile-insights'
import { BANK_SCORING_DATA, BANK_V4_SCORING_DATA_V2 } from './scoring-core'

const allPairs = { SZD: 15, HYI: 15, AVD: 15, ALX: 15, MAC: 15, KAN: 15 }

function profile(relevantCounts: GuideProfileInput['relevantCounts'], overrides: Partial<GuideProfileInput> = {}) {
  const codes = Object.keys(relevantCounts ?? {})
  return buildGuideProfile({
    source: 'cumulative',
    date: null,
    bankVersion: 4,
    scoringVersion: 2,
    visibleCodes: ALL_SCALE_CODES,
    scores: Object.fromEntries(codes.map((code) => [code, 80])),
    relevantCounts,
    ...overrides,
  })
}

function selection(insights: ProfileInsight[]) {
  return insights.map(({ id, topic, basis, tentative }) => ({
    id,
    topic,
    codes: basis.map(({ code }) => code),
    tentative,
  }))
}

describe('примеры сочетаний профиля', () => {
  it('показывает три разные темы, включая сочетание обеих триад', () => {
    const insights = buildProfileInsights(profile(allPairs))
    expect(selection(insights)).toEqual([
      { id: 'solitude', topic: 'conversation', codes: ['SZD', 'HYI'], tentative: false },
      { id: 'pause', topic: 'pause', codes: ['AVD', 'ALX'], tentative: false },
      { id: 'choice', topic: 'trust', codes: ['MAC', 'KAN'], tentative: false },
    ])
    expect(insights[2]?.basis.map(({ role }) => role)).toEqual(['dark-triad', 'light-triad'])
  })

  it.each(Object.keys(allPairs))('пропускает одиночную шкалу %s', (code) => {
    expect(buildProfileInsights(profile({ [code]: 30 }))).toEqual([])
  })

  it('пропускает пустые данные, периоды, конкретную связь и непроверенные сочетания', () => {
    expect(buildProfileInsights(profile({}))).toEqual([])
    expect(buildProfileInsights(profile({ INA: 30, SZD: 30, AAX: 30, AAV: 30, BAR: 30, DPR: 30 }))).toEqual([])
  })

  it.each([1, 4, 5, 14])('помечает пример как предварительный при %i ответах на одной из осей', (count) => {
    expect(buildProfileInsights(profile({ ALX: count, AVD: 30 }))).toMatchObject([{ id: 'pause', tentative: true }])
  })

  it.each([0, 59, undefined])('пропускает ноль, слабый балл или пропуск на ALX (%s)', (ALX) => {
    const scores = ALX === undefined ? { AVD: 80 } : { AVD: 80, ALX }
    expect(buildProfileInsights(profile({ AVD: 30, ALX: 30 }, { scores }))).toEqual([])
  })

  it('включает пример на границе в 60 баллов и 15 ответов по каждой шкале', () => {
    const data = profile({ AVD: 15, ALX: 15 }, { scores: { AVD: 60, ALX: 60 } })
    expect(selection(buildProfileInsights(data))).toEqual([
      { id: 'pause', topic: 'pause', codes: ['AVD', 'ALX'], tentative: false },
    ])
  })

  it('пропускает противоречивый счётчик, старый снимок без счётчика и заниженную уверенность', () => {
    const counts = { AVD: 30, ALX: 30 }
    expect(buildProfileInsights(profile(counts, { bank: { version: 4, totalRelevantByScale: { ALX: 29 } } })))
      .toEqual([])
    expect(buildProfileInsights(profile(counts, { relevantCounts: null }))).toEqual([])
    expect(buildProfileInsights(profile(counts, { confidence: { ALX: 'low' } }))[0]?.tentative).toBe(true)
  })

  it.each(['quiet', 'conversation'])('снимает ведущий пример при скрытии темы %s до отбора', (hidden) => {
    const data = profile({ SZD: 30, HYI: 30, AVD: 15, ALX: 30 })
    expect(buildProfileInsights(data).map(({ id }) => id)).toEqual(['solitude', 'pause'])
    expect(buildProfileInsights(data, [hidden]).map(({ id }) => id)).toEqual(['pause'])
    expect(buildProfileInsights(data, [hidden, 'pause'])).toEqual([])
  })

  it.each(['SZD', 'HYI'] as const)('пропускает пример, когда владельцем исключена ось %s', (hidden) => {
    const visibleCodes = ALL_SCALE_CODES.filter((code) => code !== hidden)
    expect(buildProfileInsights(profile({ SZD: 30, HYI: 30 }, { visibleCodes }))).toEqual([])
  })

  it('перестраивает рейтинг по самому слабому основанию и сохраняет редакционный порядок при равенстве', () => {
    const data = profile({ ...allPairs, SZD: 30, AVD: 30, MAC: 30, KAN: 30 })
    expect(buildProfileInsights(data).map(({ id }) => id)).toEqual(['choice', 'solitude', 'pause'])
    expect(buildProfileInsights(data, ['trust']).map(({ id }) => id)).toEqual(['solitude', 'pause'])
    expect(buildProfileInsights({ ...data, axes: [...data.axes].reverse() })).toEqual(buildProfileInsights(data))
  })

  it('добавляет INA последней только при достаточных данных и только к действию после уединения', () => {
    const counts = { ...allPairs, ASD: 30 }
    const base = selection(buildProfileInsights(profile(counts)))
    expect(selection(buildProfileInsights(profile({ ...counts, INA: 14 })))).toEqual(base)
    expect(selection(buildProfileInsights(profile({ ...counts, INA: 15 })))).toEqual([
      { ...base[0], codes: ['SZD', 'HYI', 'INA'] },
      base[1],
      base[2],
    ])
  })

  it('учитывает уверенность уточнения в порядке примеров и удаляет скрытое уточнение', () => {
    const counts = { SZD: 30, HYI: 30, INA: 15, AVD: 30, ALX: 30 }
    const data = profile(counts)
    expect(buildProfileInsights(data).map(({ id }) => id)).toEqual(['pause', 'solitude'])
    const withoutINA = profile(counts, { visibleCodes: ALL_SCALE_CODES.filter((code) => code !== 'INA') })
    expect(selection(buildProfileInsights(withoutINA))).toEqual([
      { id: 'solitude', topic: 'conversation', codes: ['SZD', 'HYI'], tentative: false },
      { id: 'pause', topic: 'pause', codes: ['AVD', 'ALX'], tentative: false },
    ])
  })

  it('заново выбирает основания после смены источника', () => {
    const cumulative = profile({ SZD: 31, HYI: 30, AVD: 15, ALX: 15 })
    const session = profile({ SZD: 5, HYI: 4, AVD: 16, ALX: 20 }, { source: 'session' })
    expect(buildProfileInsights(cumulative).map(({ id }) => id)).toEqual(['solitude', 'pause'])
    const [remaining] = buildProfileInsights(session)
    expect(buildProfileInsights(session)[1]).toMatchObject({ id: 'solitude', tentative: true })
    expect(remaining?.id).toBe('pause')
    expect(remaining?.basis.map(({ fact }) => fact?.answered)).toEqual([16, 20])
  })

  const bank = { version: 4, totalRelevantByScale: BANK_V4_SCORING_DATA_V2.totalRelevantByScale }

  it('в банке 5 девять ответов больше не исчерпывают HYI и INA, при пятнадцати доступен полный пример', () => {
    const current = {
      bankVersion: 5,
      bank: { version: 5, totalRelevantByScale: BANK_SCORING_DATA.totalRelevantByScale },
    }
    const compare = (n: number) => selection(buildProfileInsights(profile({ SZD: 30, HYI: n, INA: n }, current)))
    expect(compare(9)).toEqual([{ id: 'solitude', topic: 'conversation', codes: ['SZD', 'HYI'], tentative: true }])
    expect(compare(15)).toEqual([{
      id: 'solitude',
      topic: 'conversation',
      codes: ['SZD', 'HYI', 'INA'],
      tentative: false,
    }])
    expect(compare(21)).toEqual([])
  })

  it('с коротким банком 4 оставляет полную пару первой, а сочетание с HYI помечает предварительным', () => {
    const data = profile({ SZD: 30, HYI: 9, INA: 9, AVD: 15, ALX: 15 }, { bank })
    const insights = buildProfileInsights(data)
    expect(selection(insights)).toEqual([
      { id: 'pause', topic: 'pause', codes: ['AVD', 'ALX'], tentative: false },
      { id: 'solitude', topic: 'conversation', codes: ['SZD', 'HYI', 'INA'], tentative: true },
    ])
    expect(insights[1]?.basis.map(({ fact }) => fact?.confidence)).toEqual(['high', 'low', 'low'])
  })

  it('допускает короткую INA только как подтверждённое уточнение предварительного сочетания', () => {
    const data = profile({ SZD: 15, HYI: 9, INA: 8 }, { bank })
    const [solitude] = selection(buildProfileInsights(data))
    expect(solitude).toEqual({ id: 'solitude', topic: 'conversation', codes: ['SZD', 'HYI'], tentative: true })
    const strong = profile({ SZD: 15, HYI: 15, INA: 9 }, {
      bank: { ...bank, totalRelevantByScale: { ...bank.totalRelevantByScale, HYI: 15 } },
    })
    expect(selection(buildProfileInsights(strong))).toEqual([{ ...solitude, tentative: false }])
  })

  it('отличает неполный банк от противоречивого и отсутствующей оси', () => {
    expect(buildProfileInsights(profile({ SZD: 15, HYI: 10 }, { bank }))).toEqual([])
    expect(buildProfileInsights(profile({ SZD: 15, HYI: 0 }, { bank }))).toEqual([])
    for (
      const input of [
        profile({ SZD: 15, HYI: 8 }, { bank }),
        profile({ SZD: 14, HYI: 9 }, { bank }),
        profile({ SZD: 15, HYI: 9 }, { bank, bankVersion: 3 }),
        profile({ SZD: 15, HYI: 9 }),
        profile({ AVD: 15, ALX: 9 }, { bank: { version: 4, totalRelevantByScale: { ALX: 9 } } }),
      ]
    ) {
      expect(buildProfileInsights(input)).toMatchObject([{ tentative: true }])
    }
  })
})
