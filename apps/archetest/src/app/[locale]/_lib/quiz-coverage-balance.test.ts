import { describe, expect, it } from 'vitest'
import { ALL_SCALE_CODES } from '../_data/personality-types'
import { balanceQuizCoverage } from './quiz-coverage-balance'

const question = (sortOrder: number) => ({ sortOrder, id: String(sortOrder) })
const selected = Array.from({ length: 48 }, (_, n) => question(n))
const extra = [2126, 2127, 2128, 2129, 2130].map(question)
const previous = { ...Object.fromEntries(ALL_SCALE_CODES.map((code) => [code, 60])), INA: 1 }
const input = { selected, fresh: [...selected, ...extra], previous, random: () => 0.5, eligible: true, limit: 3 }

describe('Коррекция исследуемой порции', () => {
  it('добавляет только один вопрос для дефицитной оси, независимо от порядка равных кандидатов', () => {
    const result = balanceQuizCoverage(input)
    expect(result.filter((q) => extra.includes(q))).toHaveLength(1)
    expect(balanceQuizCoverage({ ...input, fresh: [...input.fresh].reverse() })).toEqual(result)
  })

  it('сохраняет базу при начатой порции, неполной истории, коротком остатке и редакциях', () => {
    for (
      const change of [{ eligible: false }, { previous: null }, { previous: {} }, { limit: 0 }, {
        selected: selected.slice(1),
      }, { fresh: input.fresh.slice(1) }]
    ) {
      const options = { ...input, ...change }
      expect(balanceQuizCoverage(options)).toBe(options.selected)
    }
  })

  it('исключает недостижимую цель и останавливается без безопасного донора', () => {
    expect(balanceQuizCoverage({ ...input, previous: { ...previous, INA: 9 } })).toEqual(selected)
    const empty = Object.fromEntries(ALL_SCALE_CODES.map((code) => [code, 0]))
    expect(balanceQuizCoverage({ ...input, previous: empty })).toEqual(selected)
  })

  it('после пяти на всех достижимых осях помогает добрать 15, учитывая длину остатка', () => {
    const reserve = [2164, 2165].map(question)
    const older = { ...input, fresh: [...selected, ...reserve], previous: { ...previous, INA: 9, HON: 13 } }
    expect(balanceQuizCoverage(older).filter((q) => reserve.includes(q))).toHaveLength(1)
    expect(balanceQuizCoverage({ ...older, fresh: [...selected, reserve[0]] })).toEqual(selected)
    expect(balanceQuizCoverage({ ...older, previous: { ...older.previous, HON: 15 } })).toEqual(selected)
  })

  it.each([15, 30])('охраняет переход другой оси через %i при повторной доминантной группе', (level) => {
    // Обе позиции дают SZD. Остальное — ресурсные шкалы и ещё слабо покрытые INA/HYI.
    const base = [656, 660, ...Array.from({ length: 46 }, (_, i) => 2096 + i)].map(question)
    const additions = [2164, 2165, 2166, 2167].map(question)
    const history = { ...previous, INA: 0, HYI: 0, HON: 1, SZD: level - 2 }
    const settings = { ...input, selected: base, fresh: [...base, ...additions], previous: history }
    expect(balanceQuizCoverage(settings)).toEqual(base)
    expect(balanceQuizCoverage({ ...settings, previous: { ...history, SZD: level } })).not.toEqual(base)
  })
})
