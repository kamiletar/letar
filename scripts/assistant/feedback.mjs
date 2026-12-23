import { randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, mkdir, open, readdir, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { z } from 'zod'
import { metricEventSchema, qualityOutcomeSchema } from '../../libs/assistant-mcp/src/metrics.ts'

const technicalCodes = ['busy', 'unavailable', 'cancelled']
const MAX_BYTES = 2 * 1024 * 1024
const MAX_FILES = 256
const namePattern = /^[a-zA-Z0-9-]{1,64}\.jsonl$/
const oracleSchema = z.strictObject({
  version: z.literal(1),
  origin: z.literal('programmatic'),
  id: z.uuid(),
  tool: metricEventSchema.shape.tool,
  profileHash: metricEventSchema.shape.profileHash,
  variant: metricEventSchema.shape.variant,
  code: qualityOutcomeSchema,
})

function records(text) {
  const lines = text.split('\n')
  const tail = lines.pop()
  return { lines: lines.filter((line) => line.length > 0), partial: tail ? 1 : 0 }
}

export function summarizeFeedback({ enabled = false, metrics = [], checks = [] } = {}) {
  const summary = {
    version: 1,
    enabled,
    totals: { accepted: 0, duplicates: 0, rejected: 0, partial: 0, pilot: 0, skipped: 0 },
    outcomes: [],
    failures: [],
  }
  if (!enabled) { return summary }
  const unique = new Map()
  const conflicts = new Set()
  const consume = (texts, schema, fromMetrics) => {
    for (const text of texts) {
      const { lines, partial } = records(text)
      summary.totals.partial += partial
      for (const line of lines) {
        let value
        try {
          value = JSON.parse(line)
        } catch {
          summary.totals.rejected++
          continue
        }
        const parsed = schema.safeParse(value)
        if (!parsed.success) {
          summary.totals.rejected++
          continue
        }
        const { id, tool, profileHash, variant } = parsed.data
        if (variant) {
          summary.totals.pilot++
          continue
        }
        const code = fromMetrics
          ? technicalCodes.includes(parsed.data.status) ? parsed.data.status : parsed.data.quality
          : parsed.data.code
        if (!code) {
          summary.totals.skipped++
          continue
        }
        const signature = JSON.stringify([tool, code, profileHash])
        if (unique.has(id)) {
          if (unique.get(id) === signature) { summary.totals.duplicates++ }
          else {
            summary.totals.rejected++
            conflicts.add(id)
          }
        } else { unique.set(id, signature) }
      }
    }
  }
  consume(metrics, metricEventSchema, true)
  consume(checks, oracleSchema, false)
  const groups = new Map()
  for (const [id, signature] of unique) {
    if (!conflicts.has(id)) { groups.set(signature, (groups.get(signature) ?? 0) + 1) }
  }
  summary.outcomes = [...groups.entries()].sort(([a], [b]) => a < b ? -1 : Number(a > b))
    .map(([key, count]) => {
      const [tool, code, profileHash] = JSON.parse(key)
      return { tool, code, profileHash, count }
    })
  summary.totals.accepted = summary.outcomes.reduce((sum, group) => sum + group.count, 0)
  summary.failures = summary.outcomes.filter(({ code }) => code !== 'verified' && !technicalCodes.includes(code))
  return summary
}

async function localDirectory(checkout, parts, create = false) {
  let path = await realpath(resolve(checkout))
  for (const part of ['.claude', 'artifacts', 'letar-assistant', ...parts]) {
    path = join(path, part)
    if (create) {
      await mkdir(path, { mode: 0o700 }).catch((error) => {
        if (error.code !== 'EEXIST') { throw error }
      })
    }
    const info = await lstat(path).catch((error) => {
      if (error.code !== 'ENOENT') { throw error }
      return null
    })
    if (!info) { return null }
    if (!info.isDirectory() || relative(path, await realpath(path))) { throw new Error('unsafe-directory') }
  }
  return path
}

async function readLogs(directory) {
  if (!directory) { return [] }
  const files = (await readdir(directory)).filter((name) => namePattern.test(name)).sort()
  if (files.length > MAX_FILES) { throw new Error('file-limit') }
  const texts = []
  for (const name of files) {
    const path = join(directory, name)
    const before = await lstat(path, { bigint: true })
    if (
      !before.isFile() || before.nlink !== 1n || before.size > BigInt(MAX_BYTES)
      || relative(path, await realpath(path))
    ) { throw new Error('unsafe-file') }
    await using file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
    const current = await file.stat({ bigint: true })
    if (current.ino !== before.ino || current.dev !== before.dev || current.nlink !== 1n) {
      throw new Error('changed-file')
    }
    const bytes = Buffer.alloc(Number(before.size))
    let offset = 0
    while (offset < bytes.length) {
      const { bytesRead } = await file.read(bytes, offset, bytes.length - offset, offset)
      if (!bytesRead) { break }
      offset += bytesRead
    }
    texts.push(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, offset)))
  }
  return texts
}

/** Читает только фиксированные локальные папки. Без флага не обращается к журналам. */
export async function collectFeedback(checkout, enabled) {
  if (!enabled) { return summarizeFeedback() }
  const metrics = await readLogs(await localDirectory(checkout, ['metrics']))
  const checks = await readLogs(await localDirectory(checkout, ['feedback', 'checks']))
  const summary = summarizeFeedback({ enabled, metrics, checks })
  const outputPath = await localDirectory(checkout, ['feedback'], true)
  const temporary = join(outputPath, `summary-${randomUUID()}.tmp`)
  try {
    await writeFile(temporary, JSON.stringify(summary) + '\n', { mode: 0o600, flag: 'wx' })
    await rename(temporary, join(outputPath, 'summary.json'))
  } finally {
    await rm(temporary, { force: true })
  }
  return summary
}

if (import.meta.main) {
  if (process.argv.length !== 3 || process.argv[2] !== '--summary') {
    console.error('Использование: bun scripts/assistant/feedback.mjs --summary')
    process.exitCode = 2
  } else {
    try {
      const result = await collectFeedback(process.cwd(), process.env.LETAR_ASSISTANT_FEEDBACK === '1')
      console.log(JSON.stringify(result, null, 2))
    } catch {
      console.error('Не удалось прочитать проверенные локальные счётчики.')
      process.exitCode = 1
    }
  }
}
