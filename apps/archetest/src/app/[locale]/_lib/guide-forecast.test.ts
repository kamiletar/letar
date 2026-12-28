import { expect, it, vi } from 'vitest'
import { bankV4Replacements } from '../_data/bank-v4/registry'
import { forecastCoverage, nextGuideLevel } from './guide-forecast'
import { readCoverageSlots } from './quiz-selection'
import { BANK_SCORING_DATA } from './scoring-core'

const replaced = new Set(bankV4Replacements.map((q) => q.originalNumber))
const bank = Object.keys(BANK_SCORING_DATA.perQuestionMax).map(Number).filter((n) => !replaced.has(n)).map((n) => ({
  id: bankV4Replacements.find((q) => q.sortOrder === n - 1)?.newId ?? 'q' + n,
  sortOrder: n - 1,
}))
const attention = bank.filter((q) => BANK_SCORING_DATA.perQuestionMax[q.sortOrder + 1]?.INA > 0)
const activity = (n: number) => ({
  answered: new Set(attention.slice(0, n).map((q) => q.id)),
  skipped: new Set<string>(),
})

it.each([[0, 9, 5], [3, 9, 5], [5, 9, null], [9, 9, null], [10, 10, null], [14, 40, 15], [15, 40, null], [
  30,
  40,
  null,
]])('ближайший полезный порог для %i из %i', (n, total, value) => {
  expect(nextGuideLevel(n!, total!)).toBe(value)
})

it('пропуск и исчерпание не побуждают повторять тест', () => {
  expect(forecastCoverage(attention.slice(0, 9), activity(9))?.axes.INA).toMatchObject({
    answered: 9,
    total: 9,
    status: 'complete',
    range: null,
  })
  expect(forecastCoverage(attention, activity(9))?.axes.INA).toMatchObject({
    answered: 9,
    total: 20,
    missing: 6,
    status: 'available',
  })
  expect(forecastCoverage(attention, activity(20))?.axes.INA).toMatchObject({
    answered: 20,
    total: 20,
    status: 'complete',
    range: null,
  })
  const partial = activity(3)
  partial.skipped = new Set(attention.slice(4).map((q) => q.id))
  expect(forecastCoverage(attention, partial)?.axes.INA).toMatchObject({
    answered: 3,
    status: 'unreachable',
    range: null,
  })
  expect(forecastCoverage(attention, activity(0))).toBeNull()
})

it('сначала завершает выданное, не подбирает его заново и не меняет историю', () => {
  const data = activity(3)
  const ids = attention.slice(3, 5).map((q) => q.id)
  const started = { ids, skipped: [ids[0]] }
  const result = forecastCoverage(attention, data, started)
  expect(result?.axes.INA).toMatchObject({ answered: 3, missing: 2, range: { low: 2, high: 2, exact: true } })
  expect(data.answered.size).toBe(3)
  expect(forecastCoverage(attention, data, { ids, skipped: [] })?.axes.INA.range?.low).toBe(1)
})

it('новая редакция заменяет вклад прошлой даже при повторе, неизвестная история не даёт срок', () => {
  const r = bankV4Replacements[0]
  expect(readCoverageSlots(bank, [r.originalId, r.newId, r.newId])?.get(r.originalId)).toBe(r.sortOrder)
  expect(readCoverageSlots(bank, [r.newId, r.originalId])?.get(r.originalId)).toBe(r.sortOrder)
  expect(readCoverageSlots(bank, ['нет'])).toBeNull()
})

it('два дефицита в одной порции не суммируются', () => {
  const small = bank.filter((q) =>
    ['INA', 'HYI'].some((code) => BANK_SCORING_DATA.perQuestionMax[q.sortOrder + 1]?.[code] > 0)
  )
  const result = forecastCoverage(small, activity(3), undefined, { both: ['INA', 'HYI'] })
  expect(result?.topics.both?.range).toEqual({ low: 1, high: 1, exact: true })
})

it('для полного банка прогноз повторяем, отделён от выдачи и не раскрывает ключи', () => {
  const spy = vi.spyOn(Math, 'random')
  try {
    const first = forecastCoverage(bank, activity(3))
    expect(first?.axes.INA.range?.low).toBeGreaterThan(0)
    expect(first).toEqual(forecastCoverage(bank, activity(3)))
    expect(spy).not.toHaveBeenCalled()
    expect(JSON.stringify(first)).not.toMatch(/RES_AFF|SPEC_INT|RES_PHYS|sortOrder|questionId/)
  } finally {
    spy.mockRestore()
  }
})
