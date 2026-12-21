import type { PersonalityTypeCode, ScaleCode } from '../_data/personality-types'
import { ALL_SCALE_CODES } from '../_data/personality-types'
import { BANK_SCORING_DATA } from './scoring-core'
import { getDominantScale, type StratifiableQuestion } from './stratified-shuffle'

/** Максимум замен на полную порцию по результатам AT-246. */
export const QUIZ_COVERAGE_SWAP_LIMIT = 3

interface BalanceOptions<T extends StratifiableQuestion> {
  selected: readonly T[]
  fresh: readonly T[]
  previous: Readonly<Partial<Record<ScaleCode, number>>> | null
  limit: number
  random: () => number
  /** Новая обычная порция после первой, история уникальных ответов известна. */
  eligible: boolean
}

const publicAxes = new Map<number, PersonalityTypeCode[]>()
function axes(order: number) {
  let value = publicAxes.get(order)
  if (!value) {
    const weights = BANK_SCORING_DATA.perQuestionMax[String(order + 1)]
    value = ALL_SCALE_CODES.filter((code) => weights?.[code] > 0)
    publicAxes.set(order, value)
  }
  return value
}

/** Равновероятный выбор среди лучших. Канонический порядок воспроизводит ничью при перестановке банка. */
function best<T extends StratifiableQuestion>(items: readonly T[], score: (q: T) => number, random: () => number) {
  let maximum = 0
  const ties: T[] = []
  for (const item of items) {
    const value = score(item)
    if (value <= 0 || value < maximum) { continue }
    if (value > maximum) { ties.length = 0 }
    maximum = value
    ties.push(item)
  }
  ties.sort((a, b) => a.sortOrder - b.sortOrder)
  return ties[Math.floor(random() * ties.length)]
}

/** AT-246. Входные списки содержат только обычные вопросы активной редакции. */
export function balanceQuizCoverage<T extends StratifiableQuestion>(
  { selected, fresh, previous, limit, random, eligible }: BalanceOptions<T>,
): readonly T[] {
  if (!eligible || !previous || selected.length !== 48 || fresh.length <= selected.length || !(limit >= 1)) {
    return selected
  }
  if (ALL_SCALE_CODES.some((code) => !Number.isSafeInteger(previous[code]) || previous[code]! < 0)) { return selected }
  const counts = previous as Record<PersonalityTypeCode, number>
  if (ALL_SCALE_CODES.every((code) => counts[code] >= 15)) { return selected }

  const used = new Set(selected.map((q) => q.id))
  const extras = fresh.filter((q) => !used.has(q.id))
  // Смешанные порции с обновлёнными позициями сохраняют очередность версий банка.
  if (extras.length !== fresh.length - selected.length) { return selected }
  const possible = { ...counts }
  for (const q of fresh) {
    for (const code of axes(q.sortOrder)) { possible[code]++ }
  }
  const goal = ALL_SCALE_CODES.some((c) => counts[c] < 5 && possible[c] >= 5) ? 5 : 15
  const after = { ...counts }
  const groups = new Map<ScaleCode | null, number>()
  for (const q of selected) {
    const group = getDominantScale(q.sortOrder)
    groups.set(group, (groups.get(group) ?? 0) + 1)
    for (const code of axes(q.sortOrder)) { after[code]++ }
  }

  const touched = new Set<PersonalityTypeCode>()
  const result = [...selected]
  for (let i = 0; i < Math.min(QUIZ_COVERAGE_SWAP_LIMIT, Math.floor(limit)); i++) {
    const wanted = new Set(ALL_SCALE_CODES.filter((c) => after[c] < goal && possible[c] >= goal && !touched.has(c)))
    if (!wanted.size) { break }
    const donor = best(result, (q) => {
      const group = getDominantScale(q.sortOrder)
      if (!group || !ALL_SCALE_CODES.includes(group as PersonalityTypeCode) || groups.get(group)! < 2) { return 0 }
      const affected = axes(q.sortOrder)
      if (affected.some((c) => counts[c] < goal || [5, 15, 30].includes(after[c]))) { return 0 }
      return Math.min(...affected.map((c) => counts[c]))
    }, random)
    if (!donor) { break }
    const addition = best(extras, (q) => {
      const affected = axes(q.sortOrder)
      if (used.has(q.id) || affected.some((c) => touched.has(c))) { return 0 }
      return affected.filter((c) => wanted.has(c)).length
    }, random)
    if (!addition) { break }
    result[result.indexOf(donor)] = addition
    used.add(addition.id)
    const outgoing = getDominantScale(donor.sortOrder)
    const incoming = getDominantScale(addition.sortOrder)
    groups.set(outgoing, groups.get(outgoing)! - 1)
    groups.set(incoming, (groups.get(incoming) ?? 0) + 1)
    for (const c of axes(donor.sortOrder)) { after[c]-- }
    for (const c of axes(addition.sortOrder)) {
      after[c]++
      if (counts[c] < goal) { touched.add(c) }
    }
  }
  return result
}
