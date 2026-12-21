import { describe, expect, it } from 'vitest'
import { ALL_SCALE_CODES, type PersonalityTypeCode } from '../_data/personality-types'
import { buildGuideProfile, guideBasisSignature, type GuideProfileInput } from './guide-profile'

const input: GuideProfileInput = {
  source: 'cumulative',
  date: '2026-12-21',
  scoringVersion: 2,
  bankVersion: 4,
  visibleCodes: ALL_SCALE_CODES,
  scores: { SZD: 72, INA: 74, HYI: 81 },
  relevantCounts: { SZD: 15, INA: 3, HYI: 9 },
  bank: { version: 4, totalRelevantByScale: { SZD: 50, INA: 9, HYI: 9 } },
}

function axis(code: PersonalityTypeCode, changes: Partial<GuideProfileInput> = {}) {
  return buildGuideProfile({ ...input, ...changes }).axes.find((item) => item.code === code)!
}

describe('основания личной инструкции', () => {
  it('учитывает каждый код ядра один раз, включая обе триады и отдельные SAD, MAS, HON', () => {
    const { axes } = buildGuideProfile(input)
    expect(axes.map(({ code }) => code)).toEqual(ALL_SCALE_CODES)
    expect(new Set(axes.map(({ code }) => code)).size).toBe(27)
    expect(axes.filter(({ role }) => role === 'dark-triad').map(({ code }) => code).sort()).toEqual([
      'ANT',
      'MAC',
      'NAR',
    ])
    expect(axes.filter(({ role }) => role === 'light-triad').map(({ code }) => code).sort()).toEqual([
      'FAI',
      'HUM',
      'KAN',
    ])
    for (const code of ['SAD', 'MAS', 'HON'] as const) { expect(axis(code).role).toBe('standalone') }
  })

  it.each(ALL_SCALE_CODES)('меняет только основание %s при изменении вспомогательной шкалы', (code) => {
    const scores = Object.fromEntries(ALL_SCALE_CODES.map((axisCode) => [axisCode, 80]))
    const relevantCounts = Object.fromEntries(ALL_SCALE_CODES.map((axisCode) => [axisCode, 15]))
    const source = { ...input, bank: undefined, scores, relevantCounts }
    const before = buildGuideProfile(source)
    const after = buildGuideProfile({ ...source, scores: { ...scores, [code]: 0 } })
    expect(before.axes.find((entry) => entry.code === code)?.hypothesis?.code).toBe(code)
    expect(after.axes.find((entry) => entry.code === code)?.hypothesis).toBeNull()
    const others = ALL_SCALE_CODES.filter((other) => other !== code)
    expect(guideBasisSignature(after, others)).toBe(guideBasisSignature(before, others))
  })

  it('отсекает скрытые шкалы и производные до чтения входных данных', () => {
    const allowed = ['SZD'] as const
    const guarded = new Proxy({ SZD: 75 }, {
      ownKeys() {
        throw new Error('Нельзя перечислять исходные данные')
      },
      get(obj, key: keyof typeof obj) {
        if (key !== 'SZD') { throw new Error('Закрытая шкала') }
        return obj[key]
      },
    })
    const profile = buildGuideProfile({
      ...input,
      scores: guarded,
      relevantCounts: guarded,
      visibleCodes: allowed,
      bank: { version: 4, totalRelevantByScale: guarded },
    })
    expect(profile.axes.find(({ code }) => code === 'HYI')).toMatchObject({
      reason: 'hidden',
      fact: null,
      hypothesis: null,
    })
    expect(JSON.stringify(profile)).not.toMatch(/RES_AFF|RES_PHYS|SPEC_INT/)
  })

  it('различает измеренный ноль, отсутствие данных и слабый сигнал', () => {
    expect(axis('SZD', { scores: { SZD: 0 } })).toMatchObject({ fact: { score: 0 }, hypothesis: null, reason: 'zero' })
    expect(axis('SZD', { relevantCounts: { SZD: 0 } })).toMatchObject({ fact: { score: null }, reason: 'missing' })
    expect(axis('SZD', { scores: { SZD: 18 } })).toMatchObject({ hypothesis: null, reason: 'below-threshold' })
    expect(axis('INA')).toMatchObject({
      reason: 'insufficient',
      fact: { answered: 3, confidence: 'insufficient' },
      hypothesis: null,
    })
    expect(axis('SZD', { relevantCounts: undefined })).toMatchObject({ fact: { answered: null }, hypothesis: null })
  })

  it('хранит покрытие и достоверность независимо и отмечает несовместимую версию банка', () => {
    expect(axis('HYI')).toMatchObject({
      fact: { bankStatus: 'exhausted', coverage: 1, total: 9, confidence: 'low' },
      hypothesis: { code: 'HYI' },
    })
    expect(axis('SZD')).toMatchObject({ fact: { bankStatus: 'partial', coverage: 0.3, confidence: 'moderate' } })
    expect(axis('HYI', { bankVersion: 3 })).toMatchObject({
      fact: { bankStatus: 'different-bank', coverage: null, total: null },
    })
    expect(axis('HYI', { bank: undefined })).toMatchObject({ fact: { bankStatus: 'unknown', coverage: null } })
    expect(axis('INA', { confidence: { INA: 'high' } })).toMatchObject({
      reason: 'insufficient',
      fact: { confidence: 'insufficient' },
    })
    expect(axis('SZD', { confidence: { SZD: 'insufficient' } })).toMatchObject({
      reason: 'insufficient',
      hypothesis: null,
    })
  })

  it('ограничивает состояния периодом и шкалы привязанности одной выбранной связью', () => {
    for (const code of ['BAR', 'DPR', 'AAX', 'AAV'] as const) {
      const scope = ['BAR', 'DPR'].includes(code) ? 'private-period' : 'specific-relationship'
      expect(axis(code, { scores: { [code]: 70 }, relevantCounts: { [code]: 15 } })).toMatchObject({
        scope,
        hypothesis: { code, scope },
      })
    }
  })

  it('отслеживает только выбранные основания и редакцию слов конкретного адресата', () => {
    const words = { topic: 'quiet', audience: 'self', revision: 1, text: 'Я выйду погулять.' } as const
    const build = (changes: Partial<GuideProfileInput>) =>
      buildGuideProfile({ ...input, authorWords: [words], ...changes })
    const before = build({})
    const basis = (changes: Partial<GuideProfileInput>) => guideBasisSignature(build(changes), ['SZD'])
    expect(before.provenance).toMatchObject({
      source: 'cumulative',
      bankVersion: 4,
      scoringVersion: 2,
      rulesVersion: 1,
      date: input.date,
    })
    expect(before.authorWords).toEqual([words])
    expect(basis({ scores: { ...input.scores, INA: 20 } })).toEqual(basis({}))
    for (
      const changes of [{ scores: { SZD: 80 } }, { relevantCounts: { SZD: 16 } }, { visibleCodes: [] }, {
        source: 'session',
      }] as const
    ) {
      expect(basis(changes)).not.toEqual(basis({}))
    }
    const after = build({ authorWords: [{ ...words, revision: 2, text: 'Я напишу другу.' }] })
    expect(guideBasisSignature(after, ['SZD'])).toBe(guideBasisSignature(before, ['SZD']))
    expect(guideBasisSignature(after, [], words)).not.toBe(guideBasisSignature(before, [], words))
    const other = { ...words, audience: 'work' } as const
    expect(guideBasisSignature(after, [], other)).toBe(guideBasisSignature(before, [], other))
    expect(guideBasisSignature(build({ source: 'session' }), [], words)).toBe(guideBasisSignature(before, [], words))
  })
})
