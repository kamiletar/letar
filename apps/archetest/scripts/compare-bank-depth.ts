/** bun apps/archetest/scripts/compare-bank-depth.ts — только локальные данные. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { ALL_SCALE_CODES, type ScaleCode } from '../src/app/[locale]/_data/personality-types'
import { isValidityQuestion } from '../src/app/[locale]/_data/validity-checks'
import { groupQuizCandidates } from '../src/app/[locale]/_lib/quiz-bank-progress'
import { coverageLimit, selectQuizPortion } from '../src/app/[locale]/_lib/quiz-selection'
import { CONFIDENCE_THRESHOLDS, countRelevantAnswered } from '../src/app/[locale]/_lib/scoring-core'
import { buildDepthPilot, depthCodes, keyOverlap } from './bank-depth'

const runs = 500
const target = CONFIDENCE_THRESHOLDS.moderate
const watch = [...depthCodes, 'RES_AFF', 'HON'] as const
type Pilot = ReturnType<typeof buildDepthPilot>

function generator(seed: number) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function trajectory({ questions, index, scoring }: Pilot, seed: number, skip: number) {
  const random = generator(seed)
  // Одна маска для общих вопросов всех редакций, независимо от порядка их выпадения.
  const refuse = generator(seed + 20000)
  const ignored = new Set(questions.filter(() => refuse() < skip).map((q) => q.id))
  const activity = { answered: new Set<string>(), skipped: new Set<string>() }
  const counts = countRelevantAnswered([], scoring)
  const first = new Map<ScaleCode, number>()
  let turn = 0
  let initialCoverage = 0
  while (true) {
    const candidates = groupQuizCandidates(questions, activity)
    if (!candidates.fresh.length) { break }
    const next = selectQuizPortion(candidates, 48, random, activity.answered.size ? counts : null, index)
    assert.equal(next.length, Math.min(48, candidates.fresh.length))
    turn++
    for (const q of next) {
      assert(!activity.answered.has(q.id) && !activity.skipped.has(q.id))
      if (ignored.has(q.id)) { activity.skipped.add(q.id) }
      else { activity.answered.add(q.id) }
    }
    const added = countRelevantAnswered(
      next.filter((q) => activity.answered.has(q.id)).map((q) => q.sortOrder),
      scoring,
    )
    for (const code of Object.keys(counts) as ScaleCode[]) {
      counts[code] += added[code]
      if (counts[code] >= target && !first.has(code)) { first.set(code, turn) }
    }
    if (turn === 4) { initialCoverage = ALL_SCALE_CODES.filter((c) => counts[c] >= CONFIDENCE_THRESHOLDS.low).length }
  }
  const total = questions.filter((q) => !isValidityQuestion(q.sortOrder)).length
  assert.equal(total, activity.skipped.size + activity.answered.size)
  assert.equal(turn, Math.ceil(total / 48))
  const accepted = questions.filter((q) => activity.answered.has(q.id)).map((q) => q.sortOrder)
  assert.deepEqual(counts, countRelevantAnswered(accepted, scoring))
  return { turn, first, initialCoverage, allSix: depthCodes.every((c) => first.has(c)) }
}

function compare(pilot: Pilot, skip: number) {
  const observations = Array.from({ length: runs }, (_, i) => trajectory(pilot, 7001 + i, skip))
  const reached = Object.fromEntries(watch.map((c) => {
    const times = observations.flatMap((row) => row.first.get(c) ?? []).sort((a, b) => a - b)
    return [c, {
      by15: times.filter((t) => t <= 15).length,
      by20: times.filter((t) => t <= 20).length,
      ever: times.length,
    }]
  }))
  return {
    skip,
    portions: observations[0].turn,
    all27ByFourth: observations.filter((o) => o.initialCoverage === ALL_SCALE_CODES.length).length,
    allSixEver: observations.filter((o) => o.allSix).length,
    reached,
  }
}

assert.equal(coverageLimit(), 3, 'Для сравнения включите штатную балансировку')
for (const edition of ['bank4', 'D1', 'D1+P1', 'D1+P1+R1'] as const) {
  const pilot = buildDepthPilot(edition)
  const fingerprint = createHash('sha256').update(JSON.stringify(pilot.questions)).digest('hex')
  const overlap = keyOverlap(pilot.questions)
  console.log(JSON.stringify({
    edition,
    runs,
    fingerprint,
    total: pilot.questions.length,
    ordinary: pilot.questions.filter((q) => !isValidityQuestion(q.sortOrder)).length,
    overlap: Object.fromEntries([...watch, 'PAG', 'DIR', 'BAR', 'DPR', 'MAS'].map((c) => [c, overlap[c as ScaleCode]])),
    results: [compare(pilot, 0), compare(pilot, 0.2)],
  }))
}
