import { describe, expect, it } from 'vitest'
import { loadBankV3Rows, planBankV4 } from '../../../../scripts/bank-v4-upgrade'
import { getCharacterReading } from '../_data/character-readings'
import { collectEvidence } from './answer-evidence'
import { compareViews, decodeView, encodeView } from './perspectives'
import { CHARACTER_CODES } from './profile-sections'

describe('От ключа до интерпретации', () => {
  it('проверяет охват десяти черт на активном банке 4 и обе локали', () => {
    const bank = planBankV4(loadBankV3Rows(), [], 'upgrade').insert.filter((q) => q.active).map((q) =>
      JSON.parse(q.options) as { scoring: Record<string, number> }[]
    )
    expect(bank).toHaveLength(2209)
    const totals = CHARACTER_CODES.map((code) => {
      for (const locale of ['ru', 'en']) {
        const reading = getCharacterReading(code, locale)!
        expect(reading.balance).toHaveLength(3)
        expect(reading.strengths).toHaveLength(3)
        expect(reading.actions).toHaveLength(6)
        for (
          const text of [
            ...reading.actions,
            ...reading.balance,
            ...reading.strengths,
            reading.portrait,
            reading.motto,
            reading.observe,
            reading.observer,
          ]
        ) { expect(text.trim().length).toBeGreaterThan(3) }
      }
      const items = bank.filter((opts) => opts.some((o) => o.scoring[code] > 0))
      const options = items.flat().filter((o) => o.scoring[code] > 0)
      const shared = options.filter((o) => Object.entries(o.scoring).some(([key, value]) => key !== code && value > 0))
      expect(items.every((opts) => new Set(opts.map((o) => o.scoring[code] ?? 0)).size > 1)).toBe(true)
      return [code, items.length, options.length, shared.length]
    })
    expect(totals).toEqual([
      ['PAR', 648, 678, 340],
      ['SZD', 1141, 1173, 379],
      ['SZT', 664, 680, 171],
      ['ANT', 987, 1045, 599],
      ['BOR', 688, 717, 541],
      ['HIS', 916, 946, 476],
      ['NAR', 948, 1000, 573],
      ['AVD', 1192, 1247, 779],
      ['DEP', 1152, 1198, 489],
      ['OBC', 1177, 1236, 368],
    ])
    expect(getCharacterReading('INA', 'ru')).toBeUndefined()
  })
  it('берёт только отвеченные вопросы, отличает вторичный вклад и не выдаёт ключи', () => {
    const make = (id: string, value: number) => ({
      id,
      scenario: id,
      scenarioEn: id,
      options: [{ text: 'другой', textEn: 'other', scoring: { PAR: 3 } }, {
        text: 'мой',
        textEn: 'mine',
        scoring: { PAR: value, SZD: 2 },
      }],
    })
    const questions = [make('weak', 1), make('clear', 3), make('skip', 3), make('zero', 0)]
    const rows = collectEvidence(questions, new Map([['weak', 1], ['clear', 1], ['zero', 1]]), ['PAR'])
    expect(rows.map((r) => r.scenario)).toEqual(['clear', 'weak', 'zero'])
    expect(rows.map((r) => r.kind)).toEqual(['direct', 'shared', 'contrast'])
    expect(rows[0].answer).toBe('мой')
    expect(JSON.stringify(rows)).not.toMatch(/scoring|selectedOption|другой|skip/)
    expect(collectEvidence(questions, new Map([['weak', 11]]), ['PAR'])).toEqual([])
  })
  it('передаёт только отмеченные наблюдения, сравнивает общие пункты, отбрасывает посторонние данные', () => {
    const a = '1203000000'
    const b = '3200000100'
    expect(decodeView(encodeView(b))).toBe(b)
    expect(compareViews(a, b)).toEqual([{ index: 0, same: false }, { index: 1, same: true }])
    for (const s of ['', '0000000000', '12345', '1234567890', '<script>']) { expect(encodeView(s)).toBe('') }
    expect(decodeView(encodeView(a) + '!')).toBeNull()
  })
})
