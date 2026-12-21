import assert from 'node:assert/strict'
import { BANK_V3_POSITION_COUNT, bankV4Replacements, getBankSlot } from '../src/app/[locale]/_data/bank-v4/registry'
import { ALL_SCALE_CODES as codes } from '../src/app/[locale]/_data/personality-types'
import { isValidityQuestion } from '../src/app/[locale]/_data/validity-checks'
import { groupQuizCandidates } from '../src/app/[locale]/_lib/quiz-bank-progress'
import { balanceQuizCoverage } from '../src/app/[locale]/_lib/quiz-coverage-balance'
import { countRelevantAnswered } from '../src/app/[locale]/_lib/scoring-core'
import { fisherYatesShuffle, getDominantScale, stratifiedSelect } from '../src/app/[locale]/_lib/stratified-shuffle'

interface Item {
  id: string
  sortOrder: number
}

function generator(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

const changes = new Map(bankV4Replacements.map((q) => [q.originalNumber, q]))
const active = Array.from({ length: BANK_V3_POSITION_COUNT }, (_, index) => {
  const change = changes.get(index + 1)
  return { id: change?.newId ?? String(index), sortOrder: change?.sortOrder ?? index }
}).filter((q) => !isValidityQuestion(q.sortOrder))
const countsOf = (items: Iterable<Item>) => countRelevantAnswered(Array.from(items, (q) => q.sortOrder))
const total = countsOf(active)
const levels = [5, 15] as const
const horizon = 16
const runs = 100
const modes = ['original', 'reverse', 'shuffled-skip'] as const
type Mode = typeof modes[number]

function trajectory(seed: number, limit: number, mode: Mode) {
  const bank = [...active]
  if (mode === 'reverse') { bank.reverse() }
  if (mode === 'shuffled-skip') { fisherYatesShuffle(bank, generator(seed + 8000)) }
  const skipRandom = generator(seed + 20000)
  const refuse = new Set(mode === 'shuffled-skip' ? active.filter(() => skipRandom() < 0.2).map((q) => q.id) : [])
  const answered = new Set<string>()
  const skipped = new Set<string>()
  const first = levels.map(() => codes.map(() => horizon + 1))
  const coverage: number[] = []
  const exposure: number[] = []
  const time: number[] = []
  let swaps = 0
  const before = countsOf([])
  for (let index = 0; index < horizon; index++) {
    const { fresh } = groupQuizCandidates(bank, { answered, skipped })
    const base = stratifiedSelect(fresh, 48, generator(seed + index * runs))
    const start = performance.now()
    const selected = balanceQuizCoverage({
      selected: base,
      fresh,
      previous: before,
      eligible: index > 0,
      random: generator(seed * 7919 + index),
      limit,
    })
    time.push(performance.now() - start)
    const baseCounts = countsOf(base)
    const proposed = countsOf(selected)
    const selectedGroups = new Set(selected.map((q) => getDominantScale(q.sortOrder)))
    assert.equal(new Set(selected.map((q) => q.id)).size, 48)
    assert(base.every((q) => selectedGroups.has(getDominantScale(q.sortOrder))))
    const replacements = selected.filter((q, i) => q !== base[i]).length
    assert(replacements <= (index === 0 ? 0 : limit))
    swaps += replacements
    for (const c of codes) {
      if (before[c] < 5) { assert(proposed[c] >= baseCounts[c]) }
      for (const step of [5, 15, 30]) {
        if (before[c] + baseCounts[c] >= step) { assert(before[c] + proposed[c] >= step) }
      }
    }
    const accepted: Item[] = []
    for (const q of selected) {
      assert(!answered.has(q.id) && !skipped.has(q.id))
      if (index < 4) { exposure.push(q.sortOrder) }
      if (refuse.has(q.id)) { skipped.add(q.id) }
      else {
        answered.add(q.id)
        accepted.push(q)
      }
    }
    const added = countsOf(accepted)
    for (const [j, c] of codes.entries()) {
      before[c] += added[c]
      for (const [k, level] of levels.entries()) {
        if (before[c] >= level && first[k][j] > horizon) { first[k][j] = index + 1 }
      }
    }
    coverage.push(codes.filter((c) => before[c] >= 5).length)
  }
  return { first, coverage, exposure, swaps, time }
}

function mean(xs: number[]) {
  return Number((xs.reduce((sum, n) => sum + n, 0) / xs.length).toFixed(3))
}

function summarize(start: number, mode: Mode) {
  const seeds = Array.from({ length: runs }, (_, i) => start + i)
  const control = seeds.map((seed) => trajectory(seed, 0, mode))
  const frequency = (rows: typeof control) => {
    const freq = new Map(active.map((q) => [q.sortOrder, 0]))
    for (const row of rows) {
      for (const order of row.exposure) { freq.set(order, freq.get(order)! + 1) }
    }
    return freq
  }
  const baseFrequency = frequency(control)
  for (const limit of [0, 1, 2, 3]) {
    const rows = limit ? seeds.map((seed) => trajectory(seed, limit, mode)) : control
    const covered = Array.from({ length: 5 }, (_, i) => mean(rows.map((r) => r.coverage[i])))
    const freq = frequency(rows)
    const exposureDelta = [...freq].map(([order, count]) => count - baseFrequency.get(order)!)
    const differences = levels.map((goal, k) => {
      const axes = codes.flatMap((c, j) => {
        if (total[c] < goal) { return [] }
        const delta = rows.map((r, i) => r.first[k][j] - control[i].first[k][j])
        return [{
          c,
          mean: mean(rows.map((r) => r.first[k][j])),
          delta: mean(delta),
          maxDelay: Math.max(...delta),
          delayed: delta.filter((x) => x > 0).length,
          censored: rows.filter((r) => r.first[k][j] > horizon).length,
        }]
      })
      return {
        goal,
        mean: mean(axes.map((a) => a.mean)),
        delta: mean(axes.map((a) => a.delta)),
        worst: axes.reduce((a, b) => b.delta > a.delta ? b : a),
        delayed: axes.reduce((n, a) => n + a.delayed, 0),
        maxDelay: Math.max(...axes.map((a) => a.maxDelay)),
        axes: process.argv.includes('--detail') ? axes : undefined,
      }
    })
    const times = rows.flatMap((r) => r.time).sort((a, b) => a - b)
    console.log(JSON.stringify({
      start,
      mode,
      limit,
      covered,
      allFourth: rows.filter((r) => r.coverage[3] === codes.length).length,
      swaps16: mean(rows.map((r) => r.swaps)),
      differences,
      exposureMin: Math.min(...exposureDelta),
      exposureMax: Math.max(...exposureDelta),
      zeroExposure: [...freq.values()].filter((v) => v === 0).length,
      exposure: process.argv.includes('--detail') ? Object.fromEntries(freq) : undefined,
      p95ms: Number(times[Math.floor(times.length * 0.95)].toFixed(2)),
    }))
  }
}

function checkBoundaries() {
  const random = generator(325)
  const initial = stratifiedSelect(active, 48, random)
  // Возврат после пяти ответов в сохранённую порцию.
  assert.equal(
    balanceQuizCoverage({
      selected: initial,
      fresh: active,
      previous: countsOf(initial.slice(0, 5)),
      eligible: false,
      random,
      limit: 3,
    }),
    initial,
  )
  const early = initial.slice(0, 5)
  const { fresh: afterFive } = groupQuizCandidates(active, {
    answered: new Set(early.map((q) => q.id)),
    skipped: new Set(),
  })
  const next = stratifiedSelect(afterFive, 48, random)
  const nextBalanced = balanceQuizCoverage({
    selected: next,
    fresh: afterFive,
    previous: countsOf(early),
    eligible: true,
    random,
    limit: 3,
  })
  assert.equal(nextBalanced.length, next.length)
  assert(nextBalanced.every((q) => !early.includes(q)))

  // Давний профиль с ответами на исходные редакции и семью пропусками. Осталось три свежих места.
  const originals = new Map(bankV4Replacements.map((q) => [q.newId, q]))
  const ordinary = active.filter((q) => !originals.has(q.id))
  const freshIds = new Set(ordinary.slice(-3).map((q) => q.id))
  const skipped = new Set(ordinary.slice(0, 7).map((q) => q.id))
  const history = active.filter((q) => !freshIds.has(q.id) && !skipped.has(q.id)).map((q) => {
    const old = originals.get(q.id)
    return old ? { id: old.originalId, sortOrder: old.originalNumber - 1 } : q
  })
  const { fresh, updated } = groupQuizCandidates(active, { answered: new Set(history.map((q) => q.id)), skipped })
  assert.equal(fresh.length, 3)
  assert.equal(updated.length, bankV4Replacements.length)
  const selected = [...fresh, ...stratifiedSelect(updated, 48 - fresh.length, random)]
  assert(selected.length <= 48 && selected.every((q) => !skipped.has(q.id)))
  assert.equal(new Set(selected.map((q) => getBankSlot(q.id))).size, selected.length)
  assert.equal(
    balanceQuizCoverage({
      selected,
      fresh,
      previous: countsOf(history),
      eligible: true,
      random,
      limit: 3,
    }),
    selected,
  )
  console.log(
    JSON.stringify({
      afterFive: 'preserved',
      nextAfterFiveSwaps: nextBalanced.filter((q, i) => q !== next[i]).length,
      oldAnswers: history.length,
      skips: skipped.size,
      fresh: fresh.length,
      updated: updated.length,
      tail: selected.length,
    }),
  )
}

checkBoundaries()
if (!process.argv.includes('--boundaries')) {
  for (const [start, modesToRun] of [[1, ['original']], [5001, modes]] as const) {
    for (const mode of modesToRun) { summarize(start, mode) }
  }
}
