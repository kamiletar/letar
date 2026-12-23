import type { Card } from '@letar/scout'
import type { AssistantSourceReference, AssistantToolResult } from './result.js'
import { createSourceReader, type GraphSourceText, readArchivedTasks } from './sources.js'
import { taskIdPattern, type TaskParser } from './task-lookup.js'

interface Decision {
  id: string
  title: string
  area: string
  date: string
  status: 'done' | 'dropped'
  outcome: string
  reference: AssistantSourceReference
}

export interface DecisionRequest {
  query: string
  area?: string
}

function taskDecision(file: GraphSourceText, parser: TaskParser): Decision | undefined {
  const { body, meta } = parser.parseTask(file.body)
  if (!body || !meta || typeof meta !== 'object' || Array.isArray(meta)) { return undefined }
  const { id, title, area, closed, status } = meta as Record<string, unknown>
  if (
    typeof id !== 'string' || !taskIdPattern.test(id)
    || !new RegExp(`/${id}(?:-[^/]+)?\\.md$`).test(file.path)
    || typeof title !== 'string' || typeof area !== 'string' || typeof closed !== 'string'
    || !/^\d{4}-\d{2}-\d{2}$/.test(closed) || status !== 'done' && status !== 'dropped'
  ) { return undefined }
  const outcome = parser.sectionText(body, 'Итог')
  if (!outcome) { return undefined }
  const heading = body.split('\n').findIndex((line) => line.trim() === '## Итог')
  if (heading < 0) { return undefined }
  const from = file.body.slice(0, file.body.length - body.length).split('\n').length + heading + 1
  const last = body.split('\n').slice(heading + 1).findIndex((line) => line.startsWith('## '))
  const end = last < 0 ? file.body.replace(/\n$/, '').split('\n').length : from + last - 1
  return {
    id,
    title: title.slice(0, 300),
    area,
    date: closed,
    status,
    outcome,
    reference: { path: file.path, sha256: file.sha256, from, to: end },
  }
}

function card(entry: Decision): Card {
  return {
    id: entry.id,
    kind: 'doc',
    path: entry.reference.path,
    line: entry.reference.from,
    title: entry.title,
    summary: '',
    topic: entry.area,
    fields: [{ text: entry.title, weight: 2 }, { text: entry.outcome, weight: 1 }],
  }
}

const order = (left: string, right: string) => left < right ? -1 : Number(left > right)

/** Выдаёт только выдержки из проверенного итога закрытой карточки. */
export function createArchiveMemory(root: string, parser: TaskParser) {
  const reader = createSourceReader(root)
  return async ({ query, area }: DecisionRequest, signal?: AbortSignal): Promise<AssistantToolResult> => {
    const { sources: archive, skipped } = await readArchivedTasks(root)
    if (signal?.aborted || skipped.changed || skipped.unreadable) {
      return { status: 'unavailable', data: null, sources: [] }
    }
    const entries = archive.flatMap((source) => {
      const entry = taskDecision(source, parser)
      return entry && (!area || entry.area === area) ? [entry] : []
    })
    const byId = new Map(entries.map((entry) => [entry.id, entry]))
    if (byId.size !== entries.length) { return { status: 'review', data: { reason: 'duplicate-id' }, sources: [] } }
    const { Bm25, buildIndex } = await import('@letar/scout')
    const index = new Bm25(buildIndex(entries.map(card)))
    const hits = index.search(query, entries.length).map(({ card, score }) => ({ entry: byId.get(card.id)!, score }))
      .sort((a, b) => b.score - a.score || order(b.entry.date, a.entry.date) || order(a.entry.id, b.entry.id))
    const sources: AssistantSourceReference[] = []
    const decisions: unknown[] = []
    const accepted = new Map<string, string>()
    let conflict = false
    let truncated = hits.length > 5
    for (const { entry } of hits.slice(0, 5)) {
      if (signal?.aborted) { return { status: 'unavailable', data: null, sources: [] } }
      const checked = await reader.readSource(entry.reference.path, entry.reference)
      if (checked.status !== 'ok') { return { status: 'review', data: { reason: 'stale' }, sources: [] } }
      const { text, path, from, to, sha256 } = checked.source
      const excerpt = text.trim().slice(0, 550)
      truncated ||= checked.source.truncated || excerpt.length < text.trim().length
      sources.push({ path, from, to, sha256 })
      decisions.push({
        id: entry.id,
        title: entry.title,
        area: entry.area,
        date: entry.date,
        status: entry.status,
        ...(entry.status === 'dropped' ? { droppedReason: excerpt } : { excerpt }),
      })
      if (entry.status !== 'done') { continue }
      const topic = `${entry.area}/${entry.title.toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()}`
      const prior = accepted.get(topic)
      if (prior && prior !== entry.outcome) { conflict = true }
      accepted.set(topic, entry.outcome)
    }
    return {
      status: conflict ? 'review' : decisions.length ? 'ok' : 'missing',
      data: { decisions, conflict },
      sources,
      truncated,
    }
  }
}
