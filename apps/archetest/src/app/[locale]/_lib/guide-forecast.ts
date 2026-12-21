import { getBankSlot } from '../_data/bank-v4/registry'
import { ALL_SCALE_CODES, type PersonalityTypeCode as Code } from '../_data/personality-types'
import { isValidityQuestion, VALIDITY_PER_SESSION } from '../_data/validity-checks'
import { groupQuizCandidates } from './quiz-bank-progress'
import { readCoverageSlots, selectQuizPortion } from './quiz-selection'
import { CONFIDENCE_THRESHOLDS, countRelevantAnswered } from './scoring-core'
import type { StratifiableQuestion as Question } from './stratified-shuffle'

type Activity = { answered: Set<string>; skipped: Set<string> }
export type StartedPortion = { ids: string[]; skipped: string[] }
type Range = { low: number; high: number; exact: boolean }

export interface AxisProgress {
  answered: number
  total: number
  target: number | null
  missing: number
  status: 'complete' | 'unreachable' | 'available' | 'sufficient'
  range: Range | null
}

export interface GuideForecast {
  started: boolean
  axes: Record<Code, AxisProgress>
  topics: Record<string, { codes: Code[]; range: Range | null }>
}

// В инструкции после 15 нет дополнительной ступени текста ради достижения 30.
export function nextGuideLevel(n: number, total: number) {
  return [CONFIDENCE_THRESHOLDS.low, CONFIDENCE_THRESHOLDS.moderate].find((t) => n < t && t <= total) ?? null
}

function randomStream(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function interval(samples: number[], exact: boolean): Range | null {
  const sorted = samples.toSorted((a, b) => a - b)
  const low = sorted[Math.floor(sorted.length * 0.1)]
  const high = sorted[Math.floor(sorted.length * 0.9)]
  return Number.isFinite(high) ? { low, high, exact } : null
}

/** Одна траектория для всех глав. Замена редакции может как добавить, так и убрать опору. */
export function* coverageRuns(
  bank: readonly Question[],
  activity: Activity,
  started?: StartedPortion,
  topics: Record<string, readonly Code[]> = {},
  seed = 7619,
): Generator<void, GuideForecast | null> {
  const slots = readCoverageSlots(bank, activity.answered)
  if (!slots?.size) { return null }
  const active = new Map(bank.map((q) => [q.id, q]))
  const current = countRelevantAnswered([...slots.values()])
  const total = countRelevantAnswered(bank.filter((q) => !isValidityQuestion(q.sortOrder)).map((q) => q.sortOrder))
  const pending = { answered: new Set(activity.answered), skipped: new Set(activity.skipped) }
  const fixed = new Map(slots)
  if (started) {
    for (const id of started.ids) {
      const q = active.get(id)
      if (!q || pending.answered.has(id) && !isValidityQuestion(q.sortOrder)) { return null }
      if (isValidityQuestion(q.sortOrder)) { continue }
      if (started.skipped.includes(id)) {
        pending.skipped.add(id)
        continue
      }
      pending.answered.add(id)
      fixed.set(getBankSlot(id), q.sortOrder)
    }
  }
  const { fresh, updated } = groupQuizCandidates(bank, pending)
  const capacity = 50 - VALIDITY_PER_SESSION
  const exact = fresh.length + updated.length <= capacity
  const targets = ALL_SCALE_CODES.map((code) => ({ code, target: nextGuideLevel(current[code], total[code]) }))
  const groups = Object.entries(topics).map(([id, codes]) => ({
    id,
    needs: targets.filter((t) => t.target !== null && codes.includes(t.code)),
    samples: [] as number[],
  })).filter((g) => g.needs.length)
  const paths = new Map(targets.map(({ code }) => [code, [] as number[]]))
  const startCounts = countRelevantAnswered([...fixed.values()])
  const possible = new Map(fixed)
  for (const q of [...fresh, ...updated]) { possible.set(getBankSlot(q.id), q.sortOrder) }
  const finalCounts = countRelevantAnswered([...possible.values()])
  const goals = targets.filter((t) =>
    t.target !== null && (finalCounts[t.code] >= t.target || startCounts[t.code] >= t.target)
  )
  const runs = exact ? 1 : 20
  for (let i = 0; i < runs; i++) {
    if (i > 0) { yield }
    const random = randomStream(seed + i * 977)
    const latest = new Map(fixed)
    let counts = startCounts
    let candidates = { fresh, updated }
    let turn = started ? 1 : 0
    const reached = new Map<Code, number>()
    const reachedTogether = new Map<string, number>()
    while (true) {
      for (const { code, target } of goals) {
        if (!reached.has(code) && counts[code] >= target!) { reached.set(code, turn) }
      }
      for (const group of groups) {
        if (!reachedTogether.has(group.id) && group.needs.every((t) => counts[t.code] >= t.target!)) {
          reachedTogether.set(group.id, turn)
        }
      }
      if (
        reached.size === goals.length
        && groups.every((g) => reachedTogether.has(g.id) || g.needs.some((t) => !goals.includes(t)))
      ) { break }
      const selected = selectQuizPortion(candidates, capacity, random, counts)
      if (!selected.length) { break }
      turn++
      const taken = new Set(selected.map((q) => q.id))
      for (const q of selected) { latest.set(getBankSlot(q.id), q.sortOrder) }
      candidates = {
        fresh: candidates.fresh.filter((q) => !taken.has(q.id)),
        updated: candidates.updated.filter((q) => !taken.has(q.id)),
      }
      counts = countRelevantAnswered([...latest.values()])
    }
    for (const { code } of targets) { paths.get(code)!.push(reached.get(code) ?? Infinity) }
    for (const group of groups) { group.samples.push(reachedTogether.get(group.id) ?? Infinity) }
  }
  const axes = {} as GuideForecast['axes']
  for (const { code, target } of targets) {
    const answered = current[code]
    const range = interval(paths.get(code)!, exact)
    axes[code] = {
      answered,
      total: total[code],
      target,
      missing: target === null ? 0 : target - answered,
      range,
      status: answered >= total[code]
        ? 'complete'
        : target === null
        ? 'sufficient'
        : !range
        ? 'unreachable'
        : 'available',
    }
  }
  return {
    axes,
    started: !!started,
    topics: Object.fromEntries(
      groups.map((g) => [g.id, { codes: g.needs.map((t) => t.code), range: interval(g.samples, exact) }]),
    ),
  }
}

/** Для автономной проверки на вымышленных данных. В приложении между прогонами отдаём управление. */
export function forecastCoverage(...args: Parameters<typeof coverageRuns>) {
  const runs = coverageRuns(...args)
  let step = runs.next()
  while (!step.done) { step = runs.next() }
  return step.value
}
