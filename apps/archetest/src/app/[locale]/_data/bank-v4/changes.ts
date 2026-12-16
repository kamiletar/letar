import type { QuizOptionData } from '../../_lib/scoring-core'
import { SCORED_SCALE_CODES } from '../personality-types'

export interface BankQuestion {
  id: string
  sortOrder: number
  active: boolean
  scenario: string
  scenarioEn: string
  options: QuizOptionData[]
}

type BankChangeContent = Pick<BankQuestion, 'scenario' | 'scenarioEn' | 'options'> & {
  originalId: string
  originalNumber: number
  reason: string
}

export type BankChange =
  & BankChangeContent
  & (
    | { kind: 'copy' }
    | { kind: 'replacement'; newId: string }
  )

interface BankUpdate {
  kind: BankChange['kind']
  original: BankQuestion
  question: BankQuestion
}

const scaleCodes = new Set<string>(SCORED_SCALE_CODES)

export function getOptionMaxima(options: QuizOptionData[]): Record<string, number> {
  const maxima: Record<string, number> = {}
  for (const option of options) {
    for (const [scale, weight] of Object.entries(option.scoring)) {
      if (weight > (maxima[scale] ?? 0)) {
        maxima[scale] = weight
      }
    }
  }
  return maxima
}

function sameKey(expected: QuizOptionData, actual: QuizOptionData): boolean {
  const fields = Object.entries(expected.scoring)
  return fields.length === Object.keys(actual.scoring).length
    && fields.every(([code, weight]) => actual.scoring[code] === weight)
}

function validateContent(change: BankChange) {
  if (!change.reason.trim() || !change.scenario.trim() || !change.scenarioEn.trim() || change.options.length !== 4) {
    throw new Error(`Нужны основание, сценарий в обеих локалях и четыре варианта: №${change.originalNumber}`)
  }
  for (const option of change.options) {
    if (!option.text.trim() || !option.textEn.trim()) {
      throw new Error(`Пустой вариант ответа в одной из локалей: №${change.originalNumber}`)
    }
    for (const [scale, weight] of Object.entries(option.scoring)) {
      if (!scaleCodes.has(scale) || !Number.isInteger(weight) || weight < 0) {
        throw new Error(`Некорректный ключ ${scale}: №${change.originalNumber}`)
      }
    }
  }
}

/** Позиции исходного банка, включая архив, остаются занятыми. Новые выделяются в одном порядке. */
export function buildBankUpdates(questions: readonly BankQuestion[], changes: readonly BankChange[]): BankUpdate[] {
  const originals = new Map<string, BankQuestion>()
  const positions = new Set<number>()
  let nextPosition = 0
  for (const question of questions) {
    if (originals.has(question.id)) {
      throw new Error(`Повтор ID в исходном банке: ${question.id}`)
    }
    if (!Number.isSafeInteger(question.sortOrder) || question.sortOrder < 0 || positions.has(question.sortOrder)) {
      throw new Error(`Недопустимый или занятый номер: ${question.sortOrder + 1}`)
    }
    originals.set(question.id, question)
    positions.add(question.sortOrder)
    nextPosition = Math.max(nextPosition, question.sortOrder + 1)
  }

  const changedIds = new Set<string>()
  const newIds = new Set<string>()
  return [...changes].sort((a, b) => a.originalNumber - b.originalNumber).map((change) => {
    const original = originals.get(change.originalId)
    if (!original?.active || original.sortOrder + 1 !== change.originalNumber) {
      throw new Error(`ID и номер не указывают на действующий оригинал: №${change.originalNumber}`)
    }
    if (changedIds.has(original.id)) {
      throw new Error(`Пакет повторно меняет оригинал: №${change.originalNumber}`)
    }
    changedIds.add(original.id)
    validateContent(change)
    const question = {
      ...original,
      scenario: change.scenario,
      scenarioEn: change.scenarioEn,
      options: change.options,
    }
    if (change.kind === 'copy') {
      if (
        original.options.length !== change.options.length
        || !original.options.every((option, index) => sameKey(option, change.options[index]))
      ) {
        throw new Error(`Редакторская правка меняет ключ или порядок вариантов: №${change.originalNumber}`)
      }
    } else {
      if (!change.newId.trim() || originals.has(change.newId) || newIds.has(change.newId)) {
        throw new Error(`Недопустимый или занятый ID новой редакции: ${change.newId}`)
      }
      newIds.add(change.newId)
      question.id = change.newId
      question.sortOrder = nextPosition++
    }
    return { kind: change.kind, original, question }
  })
}
