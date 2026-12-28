import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { buildBankUpdates, getOptionMaxima } from '../src/app/[locale]/_data/bank-v4/changes'
import { BANK_V3_POSITION_COUNT, bankV4Changes, bankV4Replacements } from '../src/app/[locale]/_data/bank-v4/registry'
import { BANK_V3_SCORING_DATA_V2, type QuizOptionData } from '../src/app/[locale]/_lib/scoring-core'
import type { prisma } from '../src/lib/db'
import { isQuestionTranslated } from './audit-lib'

export interface BankRow {
  id: string
  sortOrder: number
  active: boolean
  scenario: string
  scenarioEn: string
  options: string
  createdAt: Date
}

export type BankDirection = 'upgrade' | 'rollback'

function checkedFile(path: string, expected: string): Buffer {
  const file = readFileSync(new URL(path, import.meta.url))
  if (createHash('sha256').update(file).digest('hex') !== expected) {
    throw new Error(`Исходный файл банка изменился: ${path}`)
  }
  return file
}

export function loadBankV3Rows(): BankRow[] {
  const file = checkedFile(
    '../prisma/questions-dump.json',
    '4b3cc3fa0e1d8202fa70c993cd4dc5e0a40f7cbc664b800b7a11afe6522acc6d',
  )
  checkedFile(
    '../src/app/[locale]/_data/max-scores-per-question.json',
    'b0aac9e0c9e1a7522b45404b91ae8550b2f71331804a4bca1bae15b48a4f6755',
  )
  const parsed = JSON.parse(file.toString('utf8')) as (Omit<BankRow, 'createdAt'> & { createdAt: string })[]
  return parsed.map((row) => ({ ...row, createdAt: new Date(row.createdAt) }))
}

export function matches(current: BankRow, expected: BankRow) {
  return current.id === expected.id
    && current.active === expected.active
    && current.sortOrder === expected.sortOrder
    && current.scenario === expected.scenario
    && current.scenarioEn === expected.scenarioEn
    && (current.options === expected.options
      || isDeepStrictEqual(JSON.parse(current.options), JSON.parse(expected.options)))
}

export function planBankV4(baseline: BankRow[], current: BankRow[], direction: BankDirection) {
  const parsed = baseline.map((row) => ({ ...row, options: JSON.parse(row.options) as QuizOptionData[] }))
  if (parsed.length !== BANK_V3_POSITION_COUNT || parsed.some(({ sortOrder }) => sortOrder >= BANK_V3_POSITION_COUNT)) {
    throw new Error('Число или позиции исходного банка расходятся с реестром')
  }
  for (const question of parsed) {
    const fromReference = BANK_V3_SCORING_DATA_V2.perQuestionMax[question.sortOrder + 1] ?? {}
    const maxima = Object.fromEntries(Object.entries(fromReference).filter(([, weight]) => weight > 0))
    if (!isDeepStrictEqual(maxima, getOptionMaxima(question.options))) {
      throw new Error(`Максимум исходного вопроса расходится со справочником: №${question.sortOrder + 1}`)
    }
  }

  const changes = buildBankUpdates(parsed, bankV4Changes)
  const version4 = new Map(baseline.map((row) => [row.id, row]))
  const version3WithArchive = new Map(version4)
  const replacementOrders = new Map(bankV4Replacements.map(({ newId, sortOrder }) => [newId, sortOrder]))
  for (const { question, original, kind } of changes) {
    if (!isQuestionTranslated(question)) {
      throw new Error(`Редакция без перевода: №${original.sortOrder + 1}`)
    }
    const previous = version4.get(original.id)!
    const edited = { ...question, options: JSON.stringify(question.options), createdAt: previous.createdAt }
    if (kind === 'replacement') {
      if (replacementOrders.get(edited.id) !== edited.sortOrder) {
        throw new Error(`Позиция новой редакции расходится с реестром: ${edited.id}`)
      }
      version4.set(original.id, { ...previous, active: false })
      version3WithArchive.set(edited.id, { ...edited, active: false })
    }
    version4.set(edited.id, edited)
  }

  const version3 = new Map(baseline.map((row) => [row.id, row]))
  const known = [version3, version4, version3WithArchive].some((state) =>
    current.length === state.size && current.every((row) => {
      const expected = state.get(row.id)
      return expected && matches(row, expected)
    })
  )
  if (current.length && !known) {
    throw new Error('Состояние БД расходится с исходным банком, пакетом или проверенным откатом')
  }

  const currentById = new Map(current.map((row) => [row.id, row]))
  const target = direction === 'upgrade'
    ? version4
    : (current.length > version3.size ? version3WithArchive : version3)
  const insert: BankRow[] = []
  const update: BankRow[] = []
  for (const wanted of target.values()) {
    const existing = currentById.get(wanted.id)
    if (!existing) { insert.push(wanted) }
    else if (!matches(existing, wanted)) { update.push(wanted) }
  }
  return { insert, update, activeCount: [...target.values()].filter(({ active }) => active).length }
}

export async function applyBankV4(
  db: typeof prisma,
  direction: BankDirection,
  dryRun = false,
  initializeOnly = false,
) {
  return applyBankPlan(db, direction, dryRun, initializeOnly, planBankV4, '--upgrade-bank-v4')
}

/** Один снимок под блокировкой на проверку и запись всей редакции. */
export async function applyBankPlan(
  db: typeof prisma,
  direction: BankDirection,
  dryRun: boolean,
  initializeOnly: boolean,
  planChanges: typeof planBankV4,
  upgradeFlag: string,
) {
  const baseline = loadBankV3Rows()
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`LOCK TABLE "QuizQuestion" IN SHARE ROW EXCLUSIVE MODE`
    const current = await tx.quizQuestion.findMany()
    const plan = planChanges(baseline, current, direction)
    if (initializeOnly && current.length && (plan.insert.length || plan.update.length)) {
      throw new Error(`Существующий банк обновляется явным режимом ${upgradeFlag} после сверки`)
    }
    if (!dryRun) {
      for (let start = 0; start < plan.insert.length; start += 100) {
        await tx.quizQuestion.createMany({ data: plan.insert.slice(start, start + 100) })
      }
      for (const { id, createdAt: _createdAt, ...data } of plan.update) {
        await tx.quizQuestion.update({ where: { id }, data })
      }
    }
    return { insert: plan.insert.length, update: plan.update.length, activeCount: plan.activeCount, dryRun }
  })
}
