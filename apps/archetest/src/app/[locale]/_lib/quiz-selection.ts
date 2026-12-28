import { bankV4Replacements, getBankSlot } from '../_data/bank-v4/registry'
import { isValidityQuestion } from '../_data/validity-checks'
import { balanceQuizCoverage, QUIZ_COVERAGE_SWAP_LIMIT } from './quiz-coverage-balance'
import type { countRelevantAnswered } from './scoring-core'
import { activeSelectionIndex, type StratifiableQuestion, stratifiedSelect } from './stratified-shuffle'

/** Как в appendCumulativeAnswer: новая редакция имеет приоритет даже при последующем архивном ответе. */
export function readCoverageSlots(bank: readonly StratifiableQuestion[], answered: Iterable<string>) {
  const orders = new Map(bank.map((q) => [q.id, q.sortOrder]))
  for (const r of bankV4Replacements) { orders.set(r.originalId, r.originalNumber - 1) }
  const slots = new Map<string, number>()
  for (const id of answered) {
    const order = orders.get(id)
    if (order === undefined) { return null }
    const slot = getBankSlot(id)
    if (!isValidityQuestion(order) && (slot !== id || !slots.has(slot))) { slots.set(slot, order) }
  }
  return slots
}

/** Общий переключатель выдачи и прогноза. Ноль возвращает исходный подбор. */
export function coverageLimit() {
  return process.env.ARCHETEST_DISABLE_BALANCE === '1' ? 0 : QUIZ_COVERAGE_SWAP_LIMIT
}

/** Содержательные места одной порции. Контрольные вопросы добавляет только выдача. */
export function selectQuizPortion<T extends StratifiableQuestion>(
  { fresh, updated }: { fresh: T[]; updated: T[] },
  capacity: number,
  random: () => number = Math.random,
  previous: ReturnType<typeof countRelevantAnswered> | null = null,
  index = activeSelectionIndex,
): T[] {
  const first = stratifiedSelect(fresh, capacity, random, index).slice(0, capacity)
  const remaining = capacity - first.length
  if (remaining === 0 && previous && capacity === 48) {
    return [
      ...balanceQuizCoverage({
        selected: first,
        fresh,
        previous,
        eligible: true,
        limit: coverageLimit(),
        random,
        index,
      }),
    ]
  }
  return remaining > 0 ? [...first, ...stratifiedSelect(updated, remaining, random, index).slice(0, remaining)] : first
}
