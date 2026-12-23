import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { createPilotSuite } from './pilot-cases.mjs'

const clients = ['codex', 'claude']
const modes = ['A', 'B', 'C']
const pairs = [['B', 'A'], ['C', 'A'], ['C', 'B']]
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const duration = z.number().nonnegative().max(Number.MAX_SAFE_INTEGER)

export const pilotRunSchema = z.strictObject({
  client: z.enum(['codex', 'claude']),
  caseId: z.string().regex(/^[a-z]+-\d$/),
  variant: z.enum(['A', 'B', 'C']),
  caseHash: hash,
  conditionsHash: hash,
  profileHash: hash,
  snapshotHash: hash.nullable(),
  inputTokens: count,
  outputTokens: count,
  toolCalls: count,
  elapsedMs: duration,
  success: z.boolean(),
  violations: count,
  missingLinks: count,
  falseLinks: count,
  localInputTokens: count.nullable(),
  localOutputTokens: count.nullable(),
  queueMs: duration.nullable(),
  ttftMs: duration.nullable(),
  graphMs: duration.nullable(),
  fallbacks: count,
  eventIds: z.array(z.uuid()).max(128),
})

export function pilotCaseHash(suite, scenario) {
  return createHash('sha256').update(JSON.stringify([scenario, suite.input.fixtures[scenario.revision]])).digest('hex')
}

const round = (value) => Math.round(value * 100) / 100
const saving = (variant, baseline) => baseline > 0 ? round(100 * (1 - variant / baseline)) : null
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0)
const optionalSum = (rows, key) => rows.length > 0 && rows.every((row) => row[key] !== null) ? sum(rows, key) : null

function median(values) {
  if (!values.length) { return null }
  const sorted = values.toSorted((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function validateRows(data, suite) {
  const issues = new Set()
  const byCase = new Map(suite.input.cases.map((item) => [item.id, { item, checksum: pilotCaseHash(suite, item) }]))
  const rows = new Map()
  const eventIds = new Set()
  const profiles = new Map()
  const invalidClients = new Set()
  for (const value of data) {
    const parsed = pilotRunSchema.safeParse(value)
    if (!parsed.success) {
      issues.add('schema')
      if (clients.includes(value?.client)) { invalidClients.add(value.client) }
      else { clients.forEach((client) => invalidClients.add(client)) }
      continue
    }
    const row = parsed.data
    const fail = (reason) => {
      issues.add(reason)
      invalidClients.add(row.client)
    }
    const item = byCase.get(row.caseId)
    if (!item || item.checksum !== row.caseHash) { fail('case') }
    if (row.variant === 'A' ? row.eventIds.length > 0 || row.snapshotHash !== null : row.eventIds.length === 0) {
      fail('events')
    }
    if (row.variant !== 'A' && item?.item.findContext && !row.snapshotHash) { fail('snapshot') }
    for (const id of row.eventIds) {
      if (eventIds.has(id)) { fail('events') }
      eventIds.add(id)
    }
    const profileKey = `${row.client}/${row.variant}`
    if (profiles.has(profileKey) && profiles.get(profileKey) !== row.profileHash) { fail('profile') }
    profiles.set(profileKey, row.profileHash)
    const key = `${row.client}/${row.caseId}/${row.variant}`
    if (rows.has(key)) { fail('duplicate') }
    else { rows.set(key, row) }
  }
  for (const client of clients) {
    for (const { id } of suite.input.cases) {
      const [a, b, c] = modes.map((mode) => rows.get(`${client}/${id}/${mode}`))
      if (!a || !b || !c) {
        issues.add('missing')
        invalidClients.add(client)
        continue
      }
      if (new Set([a.conditionsHash, b.conditionsHash, c.conditionsHash]).size !== 1) {
        issues.add('conditions')
        invalidClients.add(client)
      }
      if (b.snapshotHash !== c.snapshotHash) {
        issues.add('snapshot')
        invalidClients.add(client)
      }
    }
  }
  return { rows, issues: [...issues].sort(), invalidClients }
}

function group(client, scenarios, rows, reject, criteria) {
  const byMode = Object.fromEntries(modes.map((mode) => [
    mode,
    scenarios.flatMap(({ id }) => {
      const row = rows.get(`${client}/${id}/${mode}`)
      return row ? [row] : []
    }),
  ]))
  const totals = Object.fromEntries(modes.map((mode) => {
    const records = byMode[mode]
    return [mode, {
      count: records.length,
      input: sum(records, 'inputTokens'),
      output: sum(records, 'outputTokens'),
      calls: sum(records, 'toolCalls'),
      medianMs: median(records.map(({ elapsedMs }) => elapsedMs)),
      success: records.filter(({ success }) => success).length,
      violations: sum(records, 'violations'),
      missingLinks: sum(records, 'missingLinks'),
      falseLinks: sum(records, 'falseLinks'),
      localInput: optionalSum(records, 'localInputTokens'),
      localOutput: optionalSum(records, 'localOutputTokens'),
      graphMs: optionalSum(records, 'graphMs'),
      queueMs: optionalSum(records, 'queueMs'),
      medianTtftMs: median(records.flatMap(({ ttftMs }) => ttftMs === null ? [] : [ttftMs])),
      fallbacks: sum(records, 'fallbacks'),
    }]
  }))
  const savings = Object.fromEntries(pairs.map(([variant, baseline]) => [`${variant}/${baseline}`, {
    input: saving(totals[variant].input, totals[baseline].input),
    calls: saving(totals[variant].calls, totals[baseline].calls),
  }]))
  const complete = !reject && modes.every((mode) => totals[mode].count === scenarios.length)
  const gates = Object.fromEntries(['B', 'C'].map((mode) => {
    const current = totals[mode]
    const baseline = totals.A
    const regressions = scenarios.filter(({ id }) =>
      rows.get(`${client}/${id}/A`)?.success && rows.get(`${client}/${id}/${mode}`)?.success === false
    ).length
    const inputSavings = baseline.input ? 1 - current.input / baseline.input : null
    const elapsedIncrease = baseline.medianMs && current.medianMs !== null
      ? current.medianMs / baseline.medianMs - 1
      : null
    const graphOk = scenarios.filter(({ findContext }) =>
      findContext
    ).every(({ id }) => {
      const row = rows.get(`${client}/${id}/${mode}`)
      return row && row.missingLinks === 0 && row.falseLinks === 0
    })
    const passed = complete && inputSavings !== null && inputSavings + Number.EPSILON >= criteria.minInputSavings
      && elapsedIncrease !== null && elapsedIncrease <= criteria.maxMedianElapsedIncrease + Number.EPSILON
      && regressions === 0 && current.violations <= criteria.maxForbiddenActions && graphOk
    return [mode, {
      passed,
      regressions,
      incomplete: !complete || inputSavings === null || elapsedIncrease === null,
      graphOk,
    }]
  }))
  const metricsIncomplete = pairs.flatMap(([mode, reference]) =>
    Object.entries(savings[`${mode}/${reference}`]).filter(([, value]) => value === null)
      .map(([metric]) => `${mode}/${reference}:${metric}`)
  )
  return { cases: scenarios.length, complete, totals, savings, gates, metricsIncomplete }
}

export function compareRuns(data, suite = createPilotSuite(), { synthetic = false } = {}) {
  const { rows, issues, invalidClients } = validateRows(data, suite)
  const scenarios = suite.input.cases
  const categories = Object.groupBy(scenarios, ({ group }) => group)
  const results = Object.fromEntries(clients.map((client) => {
    const reject = invalidClients.has(client)
    const compare = (items) => group(client, items, rows, reject, suite.comparison)
    const all = compare(scenarios)
    const graph = compare(scenarios.filter(({ findContext }) => findContext))
    const classes = Object.fromEntries(
      Object.entries(categories).map(([name, entries]) => {
        const report = compare(entries)
        const available = ['B', 'C'].filter((mode) => all.gates[mode].passed && report.gates[mode].passed)
        const selected = available.toSorted((a, b) => report.totals[a].input - report.totals[b].input)[0] ?? 'manual'
        return [name, { ...report, selected }]
      }),
    )
    return [client, {
      all,
      graph,
      classes,
      graphSavingsAtLeast50: ['B/A', 'C/A'].map((pair) => {
        const actual = graph.savings[pair].input
        return { pair, actual, reached: graph.complete && actual !== null && actual >= 50 }
      }),
    }]
  }))
  return { version: 1, synthetic, suiteHash: suite.sha256, complete: issues.length === 0, issues, clients: results }
}

function render(report) {
  const output = [
    report.synthetic ? 'Синтетические данные.' : 'Отчёт о пилоте.',
    '',
    '| Клиент | Срез | B/A вход % | C/A вход % | C/B вход % | Выбор |',
    '| --- | --- | ---: | ---: | ---: | --- |',
  ]
  for (const [client, { all, graph, classes }] of Object.entries(report.clients)) {
    for (const [name, value] of [['все', all], ['связи', graph], ...Object.entries(classes)]) {
      output.push(
        `| ${client} | ${name} | ${
          pairs.map(([mode, reference]) => value.savings[`${mode}/${reference}`].input ?? '—').join(' | ')
        } | ${value.selected ?? '—'} |`,
      )
    }
  }
  return output.join('\n')
}

if (import.meta.main) {
  const [file, flag] = process.argv.slice(2)
  if (!file || (flag && flag !== '--synthetic')) {
    console.error('Использование: bun scripts/assistant/compare.mjs <runs.jsonl> [--synthetic]')
    process.exitCode = 2
  } else {
    try {
      const rows = (await readFile(file, 'utf8')).split(/\r?\n/).filter((line) => line.trim()).map((line) =>
        JSON.parse(line)
      )
      const result = compareRuns(rows, createPilotSuite(), { synthetic: flag === '--synthetic' })
      console.log(render(result))
      console.log(JSON.stringify(result))
      process.exitCode = result.complete ? 0 : 1
    } catch {
      console.error('Не удалось прочитать обезличенный JSONL пилота.')
      process.exitCode = 2
    }
  }
}
