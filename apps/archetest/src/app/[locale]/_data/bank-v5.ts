import { BANK_V3_POSITION_COUNT, bankV4Replacements, matchesActiveBankV4 } from './bank-v4/registry'
import type { ScaleCode } from './personality-types'

/** Фиксированный порядок D1, P1 и R1. Тексты и редакторские заметки не нужны в клиентском расчёте. */
const groups: readonly [string, ScaleCode, number, number][] = [
  ['D1', 'INA', 13, 20],
  ['D1', 'HYI', 13, 20],
  ['D1', 'AAX', 11, 20],
  ['D1', 'AAV', 11, 20],
  ['D1', 'RES_PHYS', 11, 20],
  ['D1', 'SPEC_INT', 12, 20],
  ['P1', 'INA', 10, 12],
  ['P1', 'HYI', 10, 12],
  ['R1', 'RES_AFF', 16, 20],
  ['R1', 'HON', 16, 20],
]

const start = BANK_V3_POSITION_COUNT + bankV4Replacements.length
export const bankV5Additions = groups.flatMap(([series, code, first, last]) =>
  Array.from({ length: last - first + 1 }, (_, index) => ({ key: `${series}-${code}-${first + index}`, code }))
).map((item, index) => ({ ...item, sortOrder: start + index, id: `bank5-${start + index + 1}` }))

const newIds = new Set(bankV5Additions.map(({ id }) => id))

export function isBankV5Addition(id: string) {
  return newIds.has(id)
}

export function matchesActiveBankV5(questions: readonly { id: string; sortOrder: number }[]) {
  if (questions.length !== BANK_V3_POSITION_COUNT + bankV5Additions.length) { return false }
  const prior = questions.filter(({ sortOrder }) => sortOrder < start)
  if (!matchesActiveBankV4(prior) || prior.some(({ id }) => isBankV5Addition(id))) { return false }
  return questions.every(({ id, sortOrder }) => sortOrder < start || bankV5Additions[sortOrder - start]?.id === id)
    && new Set(questions.map((q) => q.id)).size === questions.length
}

/** Старые порции отправляются отдельно. Новую выдачу допускаем только на соответствующем снимке. */
export function matchesQuizBank(questions: readonly { id: string; sortOrder: number }[], version: number) {
  if (version === 5) { return matchesActiveBankV5(questions) }
  if (version === 4) { return matchesActiveBankV4(questions) }
  return version === 3
}
