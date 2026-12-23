import type { AssistantSourceReference } from './result.js'
import { createSourceReader, readTaskSources } from './sources.js'

export const taskIdPattern = /^LT-\d{3,9}$/
const taskStatuses = new Set(['idea', 'ready', 'doing', 'blocked', 'review', 'done', 'dropped'])

export interface TaskParser {
  parseTask: (text: string) => { meta?: unknown; body?: string; error?: string }
  sectionText: (body: string, name: string) => string
}

interface TaskLookupData {
  id: string
  reason?: 'duplicate' | 'incomplete' | 'header' | 'stale' | 'invalid-id'
  title?: string
  status?: string
  owner?: string | null
  blockedBy?: string[]
  path?: string
  droppedReason?: string | null
}

export interface TaskLookupResult {
  status: 'ok' | 'missing' | 'review'
  data: TaskLookupData
  sources: AssistantSourceReference[]
  truncated?: boolean
}

/** Проверяет запрошенный ID по отслеживаемому документу и тем же правилам разбора, что очередь. */
export function createTaskLookup(root: string, parser: TaskParser) {
  const reader = createSourceReader(root)
  return async (id: string): Promise<TaskLookupResult> => {
    const review = (reason: TaskLookupData['reason']): TaskLookupResult => ({
      status: 'review',
      data: { id, reason },
      sources: [],
    })
    if (!taskIdPattern.test(id)) { return review('invalid-id') }
    const { sources, skipped } = await readTaskSources(root, id)
    if (Object.values(skipped).some(Boolean)) { return review('incomplete') }
    if (sources.length > 1) { return review('duplicate') }
    const candidate = sources[0]
    if (!candidate) { return { status: 'missing', data: { id }, sources: [] } }
    const { path, sha256, body: text } = candidate
    const parsed = parser.parseTask(text)
    if (parsed.error || !parsed.meta || typeof parsed.meta !== 'object' || Array.isArray(parsed.meta)) {
      return review('header')
    }
    const meta = parsed.meta as Record<string, unknown>
    const { status, title, owner, blocked_by: dependencies } = meta
    if (
      meta.id !== id || typeof title !== 'string' || typeof status !== 'string' || !taskStatuses.has(status)
      || !Array.isArray(dependencies) || dependencies.some((entry) => typeof entry !== 'string')
      || /^tasks\/done\//.test(path) !== (status === 'done' || status === 'dropped')
    ) { return review('header') }
    const header = /^---\r?\n[\s\S]*?\r?\n---/.exec(text)?.[0]
    if (!header) { return review('header') }
    const verified = await reader.readSource(path, { from: 1, to: header.split('\n').length, sha256 })
    if (verified.status !== 'ok') { return review('stale') }

    const droppedReason = status === 'dropped' ? parser.sectionText(parsed.body ?? '', 'Итог') : ''
    const data = {
      id,
      path,
      status,
      title: title.slice(0, 300),
      owner: typeof owner === 'string' ? owner.slice(0, 100) || null : null,
      blockedBy: dependencies.slice(0, 24).map((entry: string) => entry.slice(0, 150)),
      ...(status === 'dropped' ? { droppedReason: droppedReason.slice(0, 600) || null } : {}),
    }
    const { from, to } = verified.source
    const citations = [{ path, from, to, sha256 }]
    if (droppedReason) {
      const reasonLine = text.split(/\r?\n/).findIndex((line) => line === '## Итог') + 1
      if (reasonLine > 0) {
        const result = await reader.readSource(path, { from: reasonLine, to: reasonLine + 8, sha256 })
        if (result.status !== 'ok') { return review('stale') }
        citations.push({ path, from: result.source.from, to: result.source.to, sha256 })
      }
    }
    const truncated = verified.source.truncated || title.length > 300 || dependencies.length > 24
      || droppedReason.length > 600
    return { status: status === 'dropped' ? 'review' : 'ok', data, sources: citations, truncated }
  }
}
