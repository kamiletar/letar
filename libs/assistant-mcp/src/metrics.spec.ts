import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createMetrics, metricEventSchema, noteGraphMetrics, noteModelMetrics } from './metrics.js'

let root: string
let directory: string
const marker = 'do-not-log-fixture-request-value'

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'letar-metrics-'))
  directory = join(root, '.claude/artifacts/letar-assistant/metrics')
})
afterEach(async () => rm(root, { recursive: true, force: true }))

async function events() {
  const files = await readdir(directory)
  const contents = await Promise.all(files.map((path) => readFile(join(directory, path), 'utf8')))
  expect(contents.join('\n')).not.toContain(marker)
  return {
    files,
    rows: contents.flatMap((text) => text.trim().split('\n').map((line) => metricEventSchema.parse(JSON.parse(line)))),
  }
}

it('пишет одно событие на внешний запрос и разделяет параллельных клиентов', async () => {
  const first = createMetrics({ root, enabled: true, mode: 'graph', variant: 'B' })
  const second = createMetrics({ root, enabled: true, mode: 'local', variant: 'C' })
  await Promise.all([
    first.measure('find_context', async () => {
      noteGraphMetrics({ graphStatus: 'ready', graphUpdate: 'reused', parsedFiles: 0, graphMs: 19 })
      return { status: 'ok', data: marker, truncated: false }
    }),
    second.measure('suggest_tests', async () =>
      second.measure('find_context', async () => {
        noteModelMetrics({ queueMs: 2, inputTokens: 100, outputTokens: 10, cache: 'hit' })
        noteModelMetrics({ queueMs: 3, inputTokens: 20, outputTokens: 5, cache: 'hit' })
        noteGraphMetrics({ graphStatus: 'ready', graphUpdate: 'published', parsedFiles: 2, graphMs: 31 })
        return { status: 'ok', data: marker, truncated: true }
      })),
  ])
  const { files, rows } = await events()
  expect(files).toHaveLength(2)
  expect(rows).toHaveLength(2)
  expect(rows.find(({ variant }) => variant === 'B')).toMatchObject({
    modelCalls: 0,
    inputTokens: null,
    graphUpdate: 'reused',
  })
  expect(rows.find(({ variant }) => variant === 'C')).toMatchObject({
    tool: 'suggest_tests',
    modelCalls: 2,
    inputTokens: 120,
    outputTokens: 15,
    queueMs: 5,
    truncated: true,
    cache: 'hit',
  })
})

it('считает отказ и отмену, а ошибка записи не меняет ответ', async () => {
  const metrics = createMetrics({ root, enabled: true, mode: 'local' })
  const deadline = AbortSignal.abort()
  await metrics.measure('review_diff', async () => {
    noteGraphMetrics({ graphStatus: 'fallback', graphFallback: 'timeout', graphMs: 2000 })
    return { status: 'busy', data: marker }
  }, deadline)
  await metrics.measure('lookup_task', async () => ({ status: 'review', data: marker }))
  const { rows } = await events()
  expect(rows).toEqual(expect.arrayContaining([
    expect.objectContaining({ status: 'cancelled', graphFallback: 'timeout', modelCalls: 0 }),
    expect.objectContaining({ status: 'review', modelCalls: 0 }),
  ]))
  const other = join(root, 'other')
  await mkdir(other)
  await writeFile(join(other, '.claude'), marker)
  const broken = createMetrics({ root: other, enabled: true, mode: 'local' })
  expect(await broken.measure('lookup_task', async () => ({ status: 'ok', data: marker }))).toEqual({
    status: 'ok',
    data: marker,
  })
})

it('оставляет место хранения пустым при выключенных метриках', async () => {
  const metrics = createMetrics({ root, enabled: false, mode: 'graph' })
  await metrics.measure('find_context', async () => ({ status: 'ok', data: marker }))
  await expect(readdir(directory)).rejects.toHaveProperty('code', 'ENOENT')
})
