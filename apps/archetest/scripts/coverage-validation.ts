import assert from 'node:assert/strict'
import { BANK_V3_POSITION_COUNT, bankV4Replacements, getBankSlot } from '../src/app/[locale]/_data/bank-v4/registry'
import { ALL_SCALE_CODES, type PersonalityTypeCode } from '../src/app/[locale]/_data/personality-types'
import { isValidityQuestion } from '../src/app/[locale]/_data/validity-checks'
import { forecastCoverage, type GuideForecast, type StartedPortion } from '../src/app/[locale]/_lib/guide-forecast'
import { groupQuizCandidates } from '../src/app/[locale]/_lib/quiz-bank-progress'
import { selectQuizPortion } from '../src/app/[locale]/_lib/quiz-selection'
import { countRelevantAnswered } from '../src/app/[locale]/_lib/scoring-core'

const replacements = new Map(bankV4Replacements.map((q) => [q.originalNumber, q]))
const bank = Array.from({ length: BANK_V3_POSITION_COUNT }, (_, sortOrder) => {
  const change = replacements.get(sortOrder + 1)
  return { id: change?.newId ?? String(sortOrder), sortOrder: change?.sortOrder ?? sortOrder }
})
const orders = new Map(bank.map((q) => [q.id, q.sortOrder]))
for (const old of bankV4Replacements) { orders.set(old.originalId, old.originalNumber - 1) }
type Activity = { answered: Set<string>; skipped: Set<string> }
const empty = (): Activity => ({ answered: new Set(), skipped: new Set() })
const copy = (a: Activity) => ({ answered: new Set(a.answered), skipped: new Set(a.skipped) })

// У проверочной выборки свой генератор Mulberry32 и отдельный диапазон семян.
function independent(seed: number) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function observed(activity: Activity) {
  const slots = new Map<string, number>()
  for (const id of activity.answered) {
    const order = orders.get(id)!
    if (!isValidityQuestion(order)) { slots.set(getBankSlot(id), order) }
  }
  return countRelevantAnswered([...slots.values()])
}

function deal(activity: Activity, random: () => number) {
  return selectQuizPortion(groupQuizCandidates(bank, activity), 48, random, observed(activity))
}

const topic = { both: ['INA', 'HYI'] as PersonalityTypeCode[] }
function observe(activity: Activity, forecast: GuideForecast, random: () => number, draft?: StartedPortion) {
  const data = copy(activity)
  const targets = ALL_SCALE_CODES.filter((c) => forecast.axes[c].range !== null)
  const reached = new Map<string, number>()
  const both = forecast.topics.both
  for (let turn = 1; turn <= Math.ceil(bank.length / 48) + 2; turn++) {
    if (turn === 1 && draft) {
      for (const id of draft.ids) {
        ;(draft.skipped.includes(id) ? data.skipped : data.answered).add(id)
      }
    } else {
      const portion = deal(data, random)
      if (!portion.length) { break }
      for (const q of portion) { data.answered.add(q.id) }
    }
    const counts = observed(data)
    for (const c of targets) {
      if (!reached.has(c) && counts[c] >= forecast.axes[c].target!) { reached.set(c, turn) }
    }
    if (both?.range && !reached.has('both') && both.codes.every((c) => counts[c] >= forecast.axes[c].target!)) {
      reached.set('both', turn)
    }
    if (targets.every((c) => reached.has(c)) && (!both?.range || reached.has('both'))) { break }
  }
  return reached
}

function validate(name: string, history: Activity, draft?: StartedPortion) {
  const start = performance.now()
  const forecast = forecastCoverage(bank, history, draft, topic)
  const ms = Math.round(performance.now() - start)
  assert(forecast)
  const current = observed(history)
  const reachable = copy(history)
  const blocked = new Set([...(draft?.skipped ?? []), ...history.skipped])
  for (const q of bank) {
    if (!blocked.has(q.id)) { reachable.answered.add(q.id) }
  }
  const available = observed(reachable)
  for (const c of ALL_SCALE_CODES) {
    const next = [5, 15].find((level) => current[c] < level && available[c] >= level)
    if (next) {
      assert.equal(forecast.axes[c].target, next)
      assert(forecast.axes[c].range, `Утерян прогноз по достижимой оси ${c}`)
    }
  }
  const independentRuns = 100
  const paths = Array.from(
    { length: independentRuns },
    (_, n) => observe(history, forecast, independent(170001 + n), draft),
  )
  const ranges = Object.entries(forecast.axes).map(([axis, p]) => ({ axis, range: p.range }))
  if (forecast.topics.both?.range) { ranges.push({ axis: 'both', range: forecast.topics.both.range }) }
  const results = ranges.flatMap(({ axis, range }) => {
    if (!range) { return [] }
    const values = paths.map((p) => p.get(axis) ?? Infinity).sort((a, b) => a - b)
    const hits = values.filter((v) => v >= range.low && v <= range.high).length
    if (range.exact) { assert.equal(hits, independentRuns) }
    return [{ axis, predicted: [range.low, range.high], actual: [values[10], values[90]], hits }]
  })
  const hits = results.reduce((n, r) => n + r.hits, 0)
  assert(results.length)
  console.log(JSON.stringify({
    name,
    history: history.answered.size,
    skips: history.skipped.size,
    started: !!draft,
    ms,
    ranges: results.length,
    hitPercent: +(hits / results.length).toFixed(1),
    weakest: results.reduce((a, b) => a.hits <= b.hits ? a : b),
    ina: results.find((r) => r.axis === 'INA'),
    topic: results.find((r) => r.axis === 'both'),
    results: process.argv.includes('--detail') ? results : undefined,
  }))
}

const buildHistory = independent(41799)
const activity = empty()
function advance() {
  for (const q of deal(activity, buildHistory)) {
    ;(buildHistory() < 0.15 ? activity.skipped : activity.answered).add(q.id)
  }
}
advance()
validate('после первой', activity)
advance()
advance()
validate('после третьей', activity)
const started = deal(activity, buildHistory).map((q) => q.id)
validate('с выданной четвёртой', activity, { ids: started, skipped: started.slice(0, 5) })
const old = empty()
for (const replacement of bankV4Replacements) { old.answered.add(replacement.originalId) }
// Из свежих оставляем короткие шкалы. Остальная история — модель уже пройденного банка.
for (const q of bank) {
  if (old.answered.has(getBankSlot(q.id)) || isValidityQuestion(q.sortOrder)) { continue }
  if (q.sortOrder >= 2128 && q.sortOrder <= 2143) { continue }
  old.answered.add(q.id)
}
validate('хвост с редакциями', old)
