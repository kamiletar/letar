import { createHash } from 'node:crypto'
import { bankV5Additions } from '../src/app/[locale]/_data/bank-v5'
import type { prisma } from '../src/lib/db'
import { applyBankPlan, type BankDirection, type BankRow, matches, planBankV4 } from './bank-v4-upgrade'
import { bankV5Cards } from './bank-v5-cards'

function loadAdditions(): BankRow[] {
  const cards = bankV5Cards()
  const snapshot = cards.map(({ id, scenario, scenarioEn, options }) => [id, scenario, scenarioEn, options])
  // Снимок исходных 71 карточек AT-271 до выделения их из модели подбора.
  if (
    cards.length !== bankV5Additions.length
    || createHash('sha256').update(JSON.stringify(snapshot)).digest('hex')
      !== 'e7fee55e9ae600992d472104c67ac9add92d5b7aaab4f11bf38bd02008b29422'
  ) {
    throw new Error('Текст или ключ банка 5 расходится с пакетом D1 + P1 + R1')
  }
  return bankV5Additions.map(({ id, sortOrder, key, code }, index) => {
    const card = cards[index]
    if (card.id !== key || card.code !== code) { throw new Error(`Изменилась позиция или шкала ${key}`) }
    return {
      id,
      sortOrder,
      active: true,
      scenario: card.scenario,
      scenarioEn: card.scenarioEn,
      options: JSON.stringify(card.options),
      createdAt: new Date('2026-12-28T00:00:00Z'),
    }
  })
}

/** Разрешены только чистая установка, проверенный банк 4 и целиком включённый или архивированный пакет. */
export function planBankV5(baseline: BankRow[], current: BankRow[], direction: BankDirection) {
  const { insert: prior, activeCount } = planBankV4(baseline, [], 'upgrade')
  const additions = loadAdditions()
  const upgrade = direction === 'upgrade'
  const byId = new Map(current.map((q) => [q.id, q]))
  const same = (q: BankRow) => {
    const row = byId.get(q.id)
    return row !== undefined && matches(row, q)
  }
  if (!current.length) {
    if (!upgrade) { throw new Error('Откат банка 5 требует заполненную базу') }
    return { insert: [...prior, ...additions], update: [], activeCount: activeCount + additions.length }
  }
  if (current.length !== byId.size || !prior.every(same)) {
    throw new Error('Исходные вопросы расходятся с банком 4. Сначала сверьте и примените --upgrade-bank-v4')
  }
  const hasPackage = current.length !== prior.length
  const enabled = hasPackage && additions.every(same)
  if (
    hasPackage
    && (current.length !== prior.length + additions.length
      || (!enabled && !additions.every((q) => same({ ...q, active: false }))))
  ) {
    throw new Error('Пакет банка 5 неполный или расходится с реестром')
  }
  return {
    insert: !hasPackage && upgrade ? additions : [],
    update: hasPackage && enabled !== upgrade ? additions.map((q) => ({ ...q, active: upgrade })) : [],
    activeCount: upgrade ? activeCount + additions.length : activeCount,
  }
}

export function applyBankV5(db: typeof prisma, direction: BankDirection, dryRun = false, initializeOnly = false) {
  return applyBankPlan(db, direction, dryRun, initializeOnly, planBankV5, '--upgrade-bank-v5')
}
