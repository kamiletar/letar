import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMetrics, noteModelMetrics, noteQualityOutcome } from '../../libs/assistant-mcp/src/metrics.ts'
import { collectFeedback, summarizeFeedback } from './feedback.mjs'

test('учитывает повтор один раз, пропускает хвост, запуск пилота и строки с текстом сессии', async () => {
  const root = await mkdtemp(join(tmpdir(), 'letar-feedback-'))
  const marker = 'MARKER_FIXTURE_PRIVATE'
  const profileHash = 'a'.repeat(64)
  const artifacts = join(root, '.claude', 'artifacts', 'letar-assistant')
  try {
    const metrics = createMetrics({ root, enabled: true, mode: 'local' })
    await metrics.measure('analyze_logs', async () => {
      noteModelMetrics({ profileHash })
      noteQualityOutcome('wrong_key')
      noteQualityOutcome('verified')
      return { status: 'review' }
    })
    const [log] = await readdir(join(artifacts, 'metrics'))
    const row = JSON.parse(await readFile(join(artifacts, 'metrics', log), 'utf8'))
    const fake = { ...row, prompt: marker }
    const pilot = { ...row, id: randomUUID(), variant: 'C' }
    const technical = { ...row, id: randomUUID(), status: 'busy' }
    const check = {
      version: 1,
      origin: 'programmatic',
      id: randomUUID(),
      tool: 'analyze_logs',
      profileHash,
      variant: null,
      code: 'verified',
    }
    const logs = [row, row, pilot, fake].map((value) => JSON.stringify(value)).join('\n') + '\n{"unfinished":'
    await writeFile(join(artifacts, 'metrics', log), logs)
    const checks = join(artifacts, 'feedback', 'checks')
    await mkdir(checks, { recursive: true })
    await writeFile(join(checks, 'fixture.jsonl'), JSON.stringify(check) + '\n')
    const first = await collectFeedback(root, true)
    expect(first.totals).toEqual({ accepted: 2, duplicates: 1, rejected: 1, partial: 1, pilot: 1, skipped: 0 })
    expect(first.failures).toEqual([{ tool: 'analyze_logs', code: 'wrong_key', profileHash, count: 1 }])
    expect(await collectFeedback(root, true)).toEqual(first)
    expect(await readFile(join(artifacts, 'feedback', 'summary.json'), 'utf8')).not.toContain(marker)
    const technicalOnly = summarizeFeedback({ enabled: true, metrics: [JSON.stringify(technical) + '\n'] })
    expect(technicalOnly.failures).toEqual([])
    expect(technicalOnly.outcomes).toMatchObject([{ code: 'busy' }])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('без флага не открывает каталог, пустой вход и чужая схема не дают исходов', async () => {
  expect(await collectFeedback('nonexistent-fixture', false)).toMatchObject({ enabled: false, outcomes: [] })
  expect(summarizeFeedback({ enabled: true })).toMatchObject({ enabled: true, failures: [], totals: { accepted: 0 } })
  const invalid = [JSON.stringify({ origin: 'manual', correction: 'MARKER_FIXTURE_PRIVATE' }) + '\n']
  const result = summarizeFeedback({ enabled: true, checks: invalid })
  expect(result).toMatchObject({ totals: { rejected: 1 }, outcomes: [] })
  expect(JSON.stringify(result)).not.toContain('MARKER_FIXTURE_PRIVATE')
})
