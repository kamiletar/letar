import type { BankChange } from './changes'
import { item1497 } from './item-1497'
import { auditPairsFirst } from './pairs-first'
import { auditPairsSecond } from './pairs-second'
import { auditReplacements } from './replacements'

/** Число исходных позиций подтверждается при построении плана из дампа. */
export const BANK_V3_POSITION_COUNT = 2209

export const bankV4Changes: readonly BankChange[] = [
  item1497,
  ...auditReplacements,
  ...auditPairsFirst,
  ...auditPairsSecond,
].sort((a, b) => a.originalNumber - b.originalNumber)

/** Соответствие сохраняется для ответов на обе редакции, в том числе после отката. */
export const bankV4Replacements = bankV4Changes
  .filter((change) => change.kind === 'replacement')
  .map((change, index) => ({ ...change, sortOrder: BANK_V3_POSITION_COUNT + index }))

const originalsByReplacement = new Map(bankV4Replacements.map(({ newId, originalId }) => [newId, originalId]))

export function getBankSlot(questionId: string): string {
  return originalsByReplacement.get(questionId) ?? questionId
}

/** Проверяем один снимок активной выдачи перед выбором порции. */
export function matchesActiveBankV4(questions: readonly { id: string; sortOrder: number }[]): boolean {
  if (questions.length !== BANK_V3_POSITION_COUNT) { return false }
  const positions = new Map(questions.map(({ id, sortOrder }) => [id, sortOrder]))
  return positions.size === BANK_V3_POSITION_COUNT
    && new Set(positions.values()).size === BANK_V3_POSITION_COUNT
    && bankV4Replacements.every(({ originalId, newId, sortOrder }) =>
      !positions.has(originalId) && positions.get(newId) === sortOrder
    )
}
