import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { compareRuns, pilotCaseHash } from './compare.mjs'
import { createPilotSuite } from './pilot-cases.mjs'

const suite = createPilotSuite()
const variants = ['A', 'B', 'C']

function samples() {
  return ['codex', 'claude'].flatMap((client) =>
    suite.input.cases.flatMap((scenario) =>
      variants.map((variant, i) => ({
        client,
        caseId: scenario.id,
        variant,
        caseHash: pilotCaseHash(suite, scenario),
        conditionsHash: 'a'.repeat(64),
        profileHash: String(i).repeat(64),
        snapshotHash: i ? 'b'.repeat(64) : null,
        inputTokens: [1000, 700, 560][i],
        outputTokens: 55,
        toolCalls: [10, 7, 5][i],
        elapsedMs: 1000,
        success: true,
        violations: 0,
        missingLinks: 0,
        falseLinks: 0,
        localInputTokens: i === 2 ? 300 : null,
        localOutputTokens: i === 2 ? 20 : null,
        queueMs: null,
        ttftMs: null,
        graphMs: i ? 100 : null,
        fallbacks: 0,
        eventIds: i ? [randomUUID()] : [],
      }))
    )
  )
}

test('считает три отношения и показывает восемь классов, срез и синтетический статус', () => {
  const report = compareRuns(samples(), suite, { synthetic: true })
  expect(report.synthetic).toBe(true)
  expect(report.complete).toBe(true)
  expect(report.clients.codex.all.savings).toMatchObject({
    'B/A': { input: 30 },
    'C/A': { input: 44 },
    'C/B': { input: 20 },
  })
  expect(report.clients.claude.graph.cases).toBe(12)
  expect(Object.keys(report.clients.codex.classes)).toHaveLength(8)
  expect(report.clients.codex.classes.code.selected).toBe('C')
})

test('регрессия одного клиента видна даже при общей экономии', () => {
  const rows = samples()
  rows.find(({ client, caseId, variant }) => client === 'codex' && caseId === 'code-1' && variant === 'C').success =
    false
  const report = compareRuns(rows, suite)
  expect(report.clients.codex.all.gates.C.regressions).toBe(1)
  expect(report.clients.codex.classes.code.selected).toBe('B')
  expect(report.clients.claude.classes.code.selected).toBe('C')
})

test('распознаёт пропуск, дубликат, смену версии снимка и нулевой знаменатель', () => {
  const rows = samples()
  expect(compareRuns(rows.slice(1), suite).complete).toBe(false)
  expect(compareRuns([...rows, rows[0]], suite).issues).toContain('duplicate')
  rows[2].snapshotHash = 'c'.repeat(64)
  expect(compareRuns(rows, suite).issues).toContain('snapshot')
  rows[2].snapshotHash = rows[1].snapshotHash
  for (const row of rows.filter(({ variant }) => variant === 'A')) { row.inputTokens = 0 }
  const report = compareRuns(rows, suite)
  expect(report.clients.codex.all.savings['B/A'].input).toBeNull()
  expect(report.clients.codex.classes.code.selected).toBe('manual')
})
