import { createHash } from 'node:crypto'
import { type ContextRequest, type ContextSearch, searchBase } from './context.js'
import type { GraphEdge, GraphPoint, GraphVertex } from './graph/edges.js'
import type { GraphImpact, GraphImpactTarget } from './graph/impact.js'
import { createGraphRefresher } from './graph/refresh.js'
import { boundedGraphFallback, noteGraphMetrics } from './metrics.js'
import type { AssistantSourceReference } from './result.js'
import { createBaseSearch } from './search-worker.js'
import { createSourceReader } from './sources.js'

export interface ContextEvidence extends AssistantSourceReference {
  id: string
}

interface ContextSymbol {
  symbol: string
  source: string
}

interface ContextLink {
  id: string
  kind: GraphEdge['kind']
  from: string
  to: string
  via?: string[]
}

export type ContextGraph =
  | { status: 'fallback'; reason: string }
  | { status: 'ask'; snapshot: string; candidates: ContextSymbol[] }
  | {
    status: 'ready'
    snapshot: string
    definition: ContextSymbol
    links: ContextLink[]
    chains: Array<{ test: boolean; links: string[] }>
    incomplete: boolean
  }

export type GraphLookupResult =
  | {
    status: 'ready'
    manifestHash: string
    result: GraphImpact
    fingerprints: Array<{ path: string; sha256: string }>
    refresh?: { parsed: number; published: boolean }
  }
  | { status: 'busy' }
  | { status: 'unavailable'; reason: string }

type GraphLookup = (target: GraphImpactTarget, signal?: AbortSignal) => Promise<GraphLookupResult>

const MAX_GRAPH_BYTES = 3700
export const graphIdentifier = /^[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*$/u
const stableId = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16)
const pointKey = ({ path, line }: GraphPoint) => JSON.stringify([path, line])
const bytes = (graph: ContextGraph, proof: ContextEvidence[]) => Buffer.byteLength(JSON.stringify({ graph, proof }))

async function verifyImpact(
  root: string,
  lookup: Extract<GraphLookupResult, { status: 'ready' }>,
  signal?: AbortSignal,
) {
  const { result, manifestHash: snapshot } = lookup
  if (result.status === 'missing') { return { graph: { status: 'fallback', reason: 'outside-index' } as const } }
  const candidates = result.status === 'ask' ? result.candidates : [result.definition]
  const chains = result.status === 'ok' ? [...result.consumers, ...result.calls] : []
  const otherEdges = result.status === 'ok' ? result.references : []
  const edges = [...chains.flatMap(({ steps }) => steps), ...otherEdges]
  const points = new Map(
    [...candidates, ...edges.flatMap(({ from, to, via }) => [from, to, ...via])].map((
      entry,
    ) => [pointKey(entry), entry]),
  )
  const hashes = new Map(lookup.fingerprints.map(({ path, sha256 }) => [path, sha256]))
  const reader = createSourceReader(root, 'graph')
  const verified = new Map<string, ContextEvidence>()
  const pointEntries = [...points]
  for (let start = 0; start < pointEntries.length; start += 8) {
    if (signal?.aborted) { return { graph: { status: 'fallback', reason: 'cancelled' } as const } }
    await Promise.all(
      pointEntries.slice(start, start + 8).map(async ([entryKey, entry]) => {
        const sha256 = hashes.get(entry.path)
        if (!sha256) { return }
        const read = await reader.readSource(entry.path, { from: entry.line, to: entry.line, sha256 })
        if (read.status === 'ok' && read.source.from === entry.line && read.source.to === entry.line) {
          const { path, from, to } = read.source
          verified.set(entryKey, { id: stableId([path, from, to, sha256]), path, from, to, sha256 })
        }
      }),
    )
  }

  const proof = new Map<string, ContextEvidence>()
  const symbols: ContextSymbol[] = []
  for (const item of candidates) {
    const evidence = verified.get(pointKey(item))
    if (!evidence) { return { graph: { status: 'fallback', reason: 'stale' } as const } }
    symbols.push({ symbol: item.name, source: evidence.id })
    proof.set(evidence.id, evidence)
  }
  if (result.status === 'ask') {
    const graph = { status: 'ask', snapshot, candidates: symbols } as const
    if (bytes(graph, [...proof.values()]) > MAX_GRAPH_BYTES) {
      return { graph: { status: 'fallback', reason: 'limit' } as const, truncated: true }
    }
    return { graph, proof: [...proof.values()], truncated: result.truncated }
  }

  const graph: Extract<ContextGraph, { status: 'ready' }> = {
    status: 'ready',
    snapshot,
    definition: symbols[0]!,
    links: [],
    chains: [],
    incomplete: result.incomplete,
  }
  let truncated = result.truncated
  function append(steps: GraphEdge[], vertex?: GraphVertex) {
    const next = new Map(proof)
    const ids: string[] = []
    const newLinks: ContextLink[] = []
    for (const edge of steps) {
      const from = verified.get(pointKey(edge.from))
      const to = verified.get(pointKey(edge.to))
      const via = edge.via.map((item) => verified.get(pointKey(item)))
      if (!from || !to || via.some((item) => !item)) {
        graph.incomplete = true
        return
      }
      const id = stableId([edge.kind, from.id, to.id, via.map((item) => item!.id)])
      ids.push(id)
      if (graph.links.some((item) => item.id === id) || newLinks.some((item) => item.id === id)) { continue }
      for (const item of [from, to, ...via]) { if (item) { next.set(item.id, item) } }
      newLinks.push({
        id,
        kind: edge.kind,
        from: from.id,
        to: to.id,
        ...(via.length ? { via: via.map((item) => item!.id) } : {}),
      })
    }
    const chain = vertex ? [{ test: vertex.test, links: ids }] : []
    const nextGraph = { ...graph, links: [...graph.links, ...newLinks], chains: [...graph.chains, ...chain] }
    if (bytes(nextGraph, [...next.values()]) > MAX_GRAPH_BYTES) {
      truncated = true
      return
    }
    graph.links.push(...newLinks)
    graph.chains.push(...chain)
    for (const [id, item] of next) { proof.set(id, item) }
  }
  for (const chain of chains) { append(chain.steps, chain.vertex) }
  for (const edge of otherEdges) { append([edge]) }
  return { graph, proof: [...proof.values()], truncated }
}

interface ContextOptions {
  base?: (request: ContextRequest, signal?: AbortSignal) => Promise<ContextSearch>
  graph?: GraphLookup
  signal?: AbortSignal
}

/** Собирает один комплект проверенных источников для MCP и внутренних сценариев. */
export async function collectContext(
  root: string,
  request: ContextRequest,
  options: ContextOptions = {},
): Promise<ContextSearch> {
  const { signal } = options
  const base = () => options.base ? options.base(request, signal) : searchBase(root, request, { signal })
  const symbol = request.query.trim()
  const target = request.target ?? (graphIdentifier.test(symbol) ? { symbol } : undefined)
  if (!options.graph || request.kind === 'docs' || !target) {
    noteGraphMetrics({ graphStatus: 'disabled' })
    return base()
  }
  // Два сплошных обхода одновременно конкурируют за диск и не укладываются в срок графа.
  const started = performance.now()
  const lookup = await options.graph(target, signal).catch(() => ({ status: 'unavailable', reason: 'worker' } as const))
  const graphMs = Math.round(performance.now() - started)
  const search = await base()
  if (lookup.status !== 'ready') {
    noteGraphMetrics({
      graphStatus: 'fallback',
      graphMs,
      graphFallback: lookup.status === 'busy' ? 'busy' : boundedGraphFallback(lookup.reason),
    })
    return { ...search, graph: { status: 'fallback', reason: lookup.status === 'busy' ? 'busy' : lookup.reason } }
  }
  const verifyStarted = performance.now()
  const verified = await verifyImpact(root, lookup, signal)
  noteGraphMetrics({
    graphStatus: verified.graph.status === 'ask' ? 'ambiguous' : verified.graph.status,
    graphFallback: verified.graph.status === 'fallback' ? boundedGraphFallback(verified.graph.reason) : null,
    graphUpdate: lookup.refresh ? lookup.refresh.published ? 'published' : 'reused' : null,
    parsedFiles: lookup.refresh?.parsed ?? null,
    graphMs,
    traversalMs: Math.round(performance.now() - verifyStarted),
  })
  return {
    ...search,
    ...verified,
    incomplete: search.incomplete || verified.graph.status === 'ready' && verified.graph.incomplete,
    truncated: search.truncated || Boolean(verified.truncated),
  }
}

interface ContextToolOptions {
  graphEnabled?: boolean
  brief?: (result: ContextSearch, query: string, signal?: AbortSignal) => Promise<ContextSearch>
}

export function createContextTools(root: string, { graphEnabled = false, brief }: ContextToolOptions = {}) {
  const base = createBaseSearch(root)
  let current: { key: string; refresh: ReturnType<typeof createGraphRefresher>; users: number } | undefined
  let status: 'disabled' | 'idle' | 'busy' | 'ready' | 'unavailable' = graphEnabled ? 'idle' : 'disabled'
  const graph: GraphLookup | undefined = graphEnabled
    ? async (target, signal) => {
      const key = JSON.stringify(target)
      if (current && current.key !== key) { return { status: 'busy' } }
      if (!current) {
        const refresh = createGraphRefresher(root, {
          work: async (internalSignal) => {
            const { runGraphBuild } = await import('./graph/worker.js')
            return runGraphBuild(root, 'worktree', internalSignal, 'refresh', target)
          },
        })
        current = { key, refresh, users: 0 }
      }
      const active = current
      active.users++
      status = 'busy'
      try {
        const result = await active.refresh.ensureGraph(signal)
        status = result.status === 'ready' ? 'ready' : 'unavailable'
        return result.status !== 'ready' ? result : result.lookup ?? { status: 'unavailable', reason: 'worker' }
      } finally {
        if (!--active.users) {
          if (current === active) { current = undefined }
          await active.refresh.close()
        }
      }
    }
    : undefined

  return {
    async searchContext(request: ContextRequest, signal?: AbortSignal) {
      const result = await collectContext(root, request, { base, graph, signal })
      return brief ? brief(result, request.query, signal) : result
    },
    getGraphStatus: () => status,
  }
}
