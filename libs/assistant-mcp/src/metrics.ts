import { AsyncLocalStorage } from 'node:async_hooks'
import { createHash, randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, mkdir, open, realpath } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { z } from 'zod'
import type { AssistantProviderStatus, AssistantWorkStatus } from './result.js'

const tools = z.enum([
  'assistant_status',
  'find_context',
  'lookup_task',
  'suggest_tests',
  'review_diff',
  'summarize_doc',
  'analyze_logs',
  'suggest_skill',
  'recall_decisions',
  'prepare_task',
])
const outcome = z.enum([
  'disabled',
  'unavailable',
  'idle',
  'busy',
  'ready',
  'ok',
  'ask',
  'missing',
  'review',
  'cancelled',
])
const quantity = z.number().nonnegative().max(Number.MAX_SAFE_INTEGER).nullable()
const cache = z.enum(['hit', 'miss', 'disabled']).nullable()
const graphState = z.enum(['ready', 'fallback', 'ambiguous', 'disabled']).nullable()
const graphUpdate = z.enum(['reused', 'published']).nullable()
const graphFallback = z.enum([
  'timeout',
  'stale',
  'busy',
  'outside-index',
  'disabled',
  'limit',
  'cancelled',
  'worker',
  'other',
]).nullable()
const MAX_LOG_BYTES = 2 * 1024 * 1024
const profileHash = createHash('sha256').update('q35-base').digest('hex')
const profileFingerprint = z.string().regex(/^[a-f0-9]{64}$/)
export const qualityOutcomeSchema = z.enum(['invalid_schema', 'wrong_key', 'bad_reference', 'ambiguous', 'verified'])

export const metricEventSchema = z.strictObject({
  version: z.literal(1),
  id: z.uuid(),
  tool: tools,
  mode: z.enum(['base', 'graph', 'local']),
  variant: z.enum(['B', 'C']).nullable(),
  profileHash: profileFingerprint.nullable(),
  quality: qualityOutcomeSchema.nullable().optional(),
  status: outcome,
  elapsedMs: quantity,
  queueMs: quantity,
  loadMs: quantity,
  ttftMs: quantity,
  inputTokens: quantity,
  replayedTokens: quantity,
  outputTokens: quantity,
  truncated: z.boolean(),
  incomplete: z.boolean(),
  modelCalls: z.number().int().nonnegative(),
  cache,
  graphStatus: graphState,
  graphUpdate,
  graphFallback,
  parsedFiles: quantity,
  graphMs: quantity,
  traversalMs: quantity,
})

export type AssistantMetricEvent = z.infer<typeof metricEventSchema>
export type AssistantMetricTool = AssistantMetricEvent['tool']
type Mode = AssistantMetricEvent['mode']
type MetricOutcome = AssistantProviderStatus | AssistantWorkStatus

export const modelMetricSchema = z.strictObject({
  profileHash: profileFingerprint.optional(),
  queueMs: quantity.optional(),
  loadMs: quantity.optional(),
  ttftMs: quantity.optional(),
  inputTokens: quantity.optional(),
  replayedTokens: quantity.optional(),
  outputTokens: quantity.optional(),
  cache: cache.optional(),
})

const graphMetricSchema = z.strictObject({
  graphStatus: graphState.optional(),
  graphUpdate: graphUpdate.optional(),
  graphFallback: graphFallback.optional(),
  parsedFiles: quantity.optional(),
  graphMs: quantity.optional(),
  traversalMs: quantity.optional(),
})

const active = new AsyncLocalStorage<AssistantMetricEvent>()
const numericModelFields = ['queueMs', 'loadMs', 'ttftMs', 'inputTokens', 'replayedTokens', 'outputTokens'] as const

export function noteModelMetrics(value: z.infer<typeof modelMetricSchema> = {}) {
  const event = active.getStore()
  if (!event) { return }
  event.modelCalls++
  const parsed = modelMetricSchema.safeParse(value)
  if (!parsed.success) {
    event.incomplete = true
    return
  }
  event.profileHash = parsed.data.profileHash ?? event.profileHash ?? profileHash
  for (const key of numericModelFields) {
    const amount = parsed.data[key]
    if (amount === null || amount === undefined) { event.incomplete = true }
    else { event[key] = (event[key] ?? 0) + amount }
  }
  if (parsed.data.cache) { event.cache = parsed.data.cache }
}

/** Сохраняет только код программной проверки; подтверждение не стирает предыдущую ошибку. */
export function noteQualityOutcome(value: z.infer<typeof qualityOutcomeSchema>) {
  const event = active.getStore()
  if (event && (!event.quality || event.quality === 'verified')) { event.quality = value }
}

export function noteGraphMetrics(value: z.infer<typeof graphMetricSchema>) {
  const event = active.getStore()
  if (!event) { return }
  const parsed = graphMetricSchema.safeParse(value)
  if (parsed.success) { Object.assign(event, parsed.data) }
  else { event.incomplete = true }
}

export function boundedGraphFallback(reason: string): z.infer<typeof graphFallback> {
  const parsed = graphFallback.safeParse(reason)
  return parsed.success ? parsed.data : 'other'
}

async function logDirectory(checkout: string) {
  if (!(await lstat(checkout)).isDirectory()) { throw new Error('Недоступен корень журнала.') }
  let path = await realpath(checkout)
  for (const part of ['.claude', 'artifacts', 'letar-assistant', 'metrics']) {
    path = join(path, part)
    await mkdir(path, { mode: 0o700 }).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'EEXIST') { throw error }
    })
    if (!(await lstat(path)).isDirectory() || relative(path, await realpath(path)) !== '') {
      throw new Error('Недоступен каталог журнала.')
    }
  }
  return path
}

export function createMetrics({ root, enabled = false, mode, variant = null }: {
  root: string
  enabled?: boolean
  mode: Mode
  variant?: AssistantMetricEvent['variant']
}) {
  const session = `${randomUUID()}.jsonl`
  let tail = Promise.resolve()
  let total = 0
  let full = false
  const checkout = resolve(root)

  function append(event: AssistantMetricEvent) {
    const parsed = metricEventSchema.safeParse(event)
    if (!parsed.success) { return Promise.resolve() }
    const line = JSON.stringify(parsed.data) + '\n'
    tail = tail.then(async () => {
      if (full) { return }
      const bytes = Buffer.byteLength(line)
      if (total + bytes > MAX_LOG_BYTES) {
        full = true
        return
      }
      const directory = await logDirectory(checkout)
      const path = join(directory, session)
      const flags = constants.O_WRONLY | constants.O_APPEND | (constants.O_NOFOLLOW ?? 0)
        | (!total ? constants.O_CREAT | constants.O_EXCL : 0)
      await using file = await open(path, flags, 0o600)
      const info = await file.stat()
      if (!info.isFile() || info.nlink !== 1 || info.size !== total || relative(path, await realpath(path)) !== '') {
        full = true
        return
      }
      await file.writeFile(line, 'utf8')
      total += bytes
    }).catch(() => undefined)
    return tail
  }

  return {
    async measure<T extends { status: MetricOutcome; truncated?: boolean }>(
      tool: AssistantMetricTool,
      handle: () => Promise<T>,
      signal?: AbortSignal,
    ) {
      if (!enabled || active.getStore()) { return handle() }
      const start = performance.now()
      const event: AssistantMetricEvent = {
        version: 1,
        id: randomUUID(),
        tool,
        mode,
        variant,
        profileHash: null,
        quality: null,
        status: 'unavailable',
        elapsedMs: null,
        queueMs: null,
        loadMs: null,
        ttftMs: null,
        inputTokens: null,
        replayedTokens: null,
        outputTokens: null,
        truncated: false,
        incomplete: false,
        modelCalls: 0,
        cache: null,
        graphStatus: null,
        graphUpdate: null,
        graphFallback: null,
        parsedFiles: null,
        graphMs: null,
        traversalMs: null,
      }
      try {
        const result = await active.run(event, handle)
        event.status = result.status
        event.truncated = Boolean(result.truncated)
        return result
      } finally {
        event.elapsedMs = Math.round(performance.now() - start)
        if (signal?.aborted) { event.status = 'cancelled' }
        await append(event)
      }
    },
  }
}
