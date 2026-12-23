import type { ContextEvidence, ContextGraph } from './context-graph.js'
import type { ContextRequest, ContextSearch } from './context.js'
import type { DecisionRequest } from './memory.js'
import type { AssistantProviderStatus, AssistantSourceReference, AssistantToolResult } from './result.js'
import type { SkillRequest } from './skills.js'
import { createSourceReader } from './sources.js'
import { taskIdPattern, type TaskLookupResult, type TaskParser } from './task-lookup.js'

interface BriefDependencies {
  lookup: (id: string) => Promise<TaskLookupResult>
  parse: TaskParser
  search: (input: ContextRequest, signal: AbortSignal) => Promise<ContextSearch>
  skill: (input: SkillRequest, signal: AbortSignal, model: boolean) => Promise<AssistantToolResult>
  memory: (input: DecisionRequest, signal: AbortSignal) => Promise<AssistantToolResult>
  provider: (signal: AbortSignal) => Promise<AssistantProviderStatus>
  owner?: string
}

const MAX_BYTES = 6 * 1024
const quote = '`'
const explicitSymbol = new RegExp(quote + '([$A-Za-z_][$\\w]{0,159})\\((?:[^' + quote + ']*)\\)' + quote)

function acceptanceRange(text: string, reference: AssistantSourceReference): AssistantSourceReference | undefined {
  const lines = text.split('\n')
  const heading = lines.findIndex((line) => line.trim() === '## Приёмка')
  if (heading < 0) { return undefined }
  const next = lines.findIndex((line, index) => index > heading && line.startsWith('## '))
  return { ...reference, from: heading + 1, to: next < 0 ? lines.length : next }
}

function boundedGraph(graph: ContextGraph | undefined, proof: ContextEvidence[]): ContextGraph | undefined {
  if (!graph || graph.status === 'fallback') { return graph }
  const ids = new Set(proof.map(({ id }) => id))
  if (graph.status === 'ask') {
    const candidates = graph.candidates.filter(({ source }) => ids.has(source))
    return candidates.length >= 2 ? { ...graph, candidates } : { status: 'fallback', reason: 'limit' }
  }
  if (!ids.has(graph.definition.source)) { return { status: 'fallback', reason: 'limit' } }
  const links = graph.links.filter(({ from, to, via = [] }) => [from, to, ...via].every((id) => ids.has(id)))
  const allowed = new Set(links.map(({ id }) => id))
  const chains = graph.chains.filter((chain) => chain.links.every((id) => allowed.has(id)))
  return { ...graph, links, chains, incomplete: graph.incomplete || links.length !== graph.links.length }
}

function fits(result: AssistantToolResult) {
  return Buffer.byteLength(JSON.stringify({ truncated: false, ...result })) <= MAX_BYTES
}

/** Собирает справку по текущей карточке и проверяет источники перед выдачей. */
export function createTaskBrief(root: string, deps: BriefDependencies) {
  const reader = createSourceReader(root)
  const graphReader = createSourceReader(root, 'graph')
  return async (id: string, signal: AbortSignal): Promise<AssistantToolResult> => {
    const task = await deps.lookup(id)
    const [header] = task.sources
    if (!header || task.status === 'missing' || ['done', 'dropped'].includes(task.data.status ?? '')) { return task }
    const result: AssistantToolResult = { status: 'review', data: { task: task.data }, sources: task.sources }
    const loaded = await reader.readSource(header.path, { sha256: header.sha256 })
    if (loaded.status !== 'ok') { return { ...result, sources: [] } }
    const { body } = deps.parse.parseTask(loaded.source.text)
    const acceptance = deps.parse.sectionText(body ?? '', 'Приёмка')
    const why = deps.parse.sectionText(body ?? '', 'Что и зачем')
    const acceptanceRef = acceptanceRange(loaded.source.text, header)
    const blockedBy = task.data.blockedBy ?? []
    const dependencies = []
    for (const entry of blockedBy) {
      if (!taskIdPattern.test(entry)) {
        dependencies.push({ text: entry, state: 'waiting' })
        continue
      }
      const dep = await deps.lookup(entry)
      dependencies.push({
        id: entry,
        state: dep.data.status ?? dep.status,
        ...(dep.data.status === 'dropped' ? { reason: dep.data.droppedReason ?? null } : {}),
        ...(dep.sources[0] ? { source: dep.sources[0] } : {}),
      })
    }
    const query = [task.data.title, why, acceptance].filter(Boolean).join(' ').slice(0, 512)
    const match = explicitSymbol.exec(`${why}\n${acceptance}`)
    const target = match ? { symbol: match[1]! } : undefined
    const partial: string[] = []
    const [context, memory, provider] = await Promise.all([
      deps.search({ query, kind: 'all', limit: 5, target }, signal).catch(() => undefined),
      deps.memory({ query }, signal).catch(() => undefined),
      deps.provider(signal).catch(() => 'unavailable' as const),
    ])
    if (!context || context.incomplete || context.graph?.status === 'fallback') { partial.push('context') }
    if (!memory || memory.status === 'unavailable') { partial.push('memory') }
    if (provider === 'disabled' || provider === 'unavailable' || provider === 'busy') { partial.push('model') }

    const proof: ContextEvidence[] = []
    const citations = new Map<string, AssistantSourceReference>()
    const put = (item: AssistantSourceReference) => {
      const { path, from, to, sha256 } = item
      citations.set(JSON.stringify([path, from, to, sha256]), { path, from, to, sha256 })
    }
    for (const ref of [...(context?.proof ?? []), ...(context?.matches ?? [])]) {
      if (citations.size >= 5) { break }
      const read = ref.path.startsWith('apps/') ? graphReader : reader
      if ((await read.readSource(ref.path, ref)).status === 'ok') {
        put(ref)
        if ('id' in ref && typeof ref.id === 'string') { proof.push({ ...ref, id: ref.id }) }
      } else if (!partial.includes('stale-context')) { partial.push('stale-context') }
    }
    const files = [...citations.values()].map(({ path }) => path)
    const skill = await deps.skill({ query, paths: [...new Set(files)] }, signal, false).catch(() => undefined)
    if (!skill || skill.status !== 'ok') { partial.push('skill') }

    const current = await reader.readSource(header.path, header)
    if (signal.aborted || current.status !== 'ok') {
      return {
        status: signal.aborted ? 'unavailable' : 'review',
        data: { id, reason: 'interrupted-or-stale' },
        sources: [],
      }
    }
    const needsReview = task.status !== 'ok' || task.data.status === 'doing' && task.data.owner !== deps.owner
      || dependencies.some((entry) => entry.state !== 'done') || partial.includes('stale-context')
      || memory?.status === 'review'
    const graph = boundedGraph(context?.graph, proof)
    const data: Record<string, unknown> = {
      task: task.data,
      dependencies,
      acceptance: acceptance.slice(0, 1300),
      acceptanceSource: acceptanceRef ?? null,
      provider,
      partial,
      files: [...new Set(files)],
      graph: partial.includes('stale-context') ? null : graph ?? null,
      proof: partial.includes('stale-context') ? [] : proof,
      brief: partial.includes('stale-context') ? null : context?.brief ?? null,
      skill: skill?.status === 'ok' ? (skill.data as { name?: string; rules?: string[] })?.name : null,
      rules: (skill?.data as { rules?: string[] } | undefined)?.rules ?? [],
      decisions: (memory?.data as { decisions?: unknown[] } | undefined)?.decisions?.slice(0, 2) ?? [],
    }
    const sources: AssistantSourceReference[] = [
      header,
      ...(acceptanceRef ? [acceptanceRef] : []),
      ...citations.values(),
      ...(memory?.sources.slice(0, 2) ?? []),
    ]
    const reply: AssistantToolResult = {
      status: needsReview ? 'review' : graph?.status === 'ask' ? 'ask' : 'ok',
      data,
      sources,
      truncated: task.truncated || loaded.source.truncated || acceptance.length > 1300,
    }
    for (const key of ['decisions', 'brief', 'rules', 'graph', 'files'] as const) {
      if (fits(reply)) { break }
      delete data[key]
      if (key === 'graph') { delete data.proof }
      reply.truncated = true
    }
    while (!fits(reply) && sources.length > 2) {
      sources.pop()
      reply.truncated = true
    }
    while (!fits(reply) && dependencies.length > 1) {
      dependencies.pop()
      reply.truncated = true
    }
    if (!fits(reply)) {
      return {
        status: 'review',
        data: { id, owner: task.data.owner ?? null, reason: 'open-card', acceptanceSource: acceptanceRef ?? header },
        sources: [acceptanceRef ?? header],
        truncated: true,
      }
    }
    return reply
  }
}
