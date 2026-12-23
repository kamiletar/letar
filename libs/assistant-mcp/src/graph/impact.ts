import { type GraphEdge, graphPointOrder, type GraphVertex, type LinkedGraph } from './edges.js'

export interface GraphImpactTarget {
  symbol: string
  path?: string
  line?: number
}

export interface GraphChain {
  vertex: GraphVertex
  steps: GraphEdge[]
}

interface GraphImpactScope {
  incomplete: boolean
  unknown: number
  truncated: boolean
}

export type GraphImpact =
  & GraphImpactScope
  & (
    | { status: 'missing'; reason: 'outside-index' }
    | { status: 'ask'; candidates: GraphVertex[] }
    | {
      status: 'ok'
      definition: GraphVertex
      directCalls: GraphEdge[]
      calls: GraphChain[]
      consumers: GraphChain[]
      tests: GraphChain[]
      references: GraphEdge[]
      projects: string[]
      visited: number
    }
  )

const MAX_DEPTH = 3
const MAX_VERTICES = 200
const MAX_CHAINS = 8
const isCall = (edge: GraphEdge) => edge.kind === 'call' || edge.kind === 'jsx'
const chainOrder = (a: GraphChain, b: GraphChain) =>
  a.steps.length - b.steps.length || graphPointOrder(a.vertex, b.vertex)

function selectDefinition(graph: LinkedGraph, target: GraphImpactTarget, vertices: ReadonlyMap<string, GraphVertex>) {
  const path = target.path?.replaceAll('\\', '/')
  const matches = (point: Pick<GraphVertex, 'path' | 'line'>) =>
    (!path || point.path === path) && (!target.line || point.line === target.line)
  const direct = graph.vertices.filter((item) => item.kind !== 'file' && item.name === target.symbol && matches(item))
  const candidates = new Map(direct.map((item) => [item.id, item]))
  for (const edge of graph.edges) {
    if (
      edge.kind !== 'reexport' || edge.from.name !== target.symbol || !(matches(edge.from) || matches(edge.to))
    ) { continue }
    const item = vertices.get(edge.toId)
    if (item && item.kind !== 'file') { candidates.set(item.id, item) }
  }
  return [...candidates.values()].sort(graphPointOrder)
}

/** Даёт ограниченное статическое свидетельство использования без запуска кода и тестов. */
export function impact(graph: LinkedGraph, target: GraphImpactTarget): GraphImpact {
  const unknown = graph.unknown.length
  const scope = { incomplete: graph.incomplete || unknown > 0, unknown, truncated: false }
  const vertices = new Map(graph.vertices.map((item) => [item.id, item]))
  const candidates = selectDefinition(graph, target, vertices)
  const definition = candidates[0]
  if (!definition) { return { ...scope, status: 'missing', reason: 'outside-index' } }
  if (candidates.length > 1) {
    return {
      ...scope,
      status: 'ask',
      candidates: candidates.slice(0, MAX_CHAINS),
      truncated: candidates.length > MAX_CHAINS,
    }
  }

  const visited = new Set<string>([definition.id])
  let truncated = false
  function walk(start: GraphVertex, direction: 'incoming' | 'outgoing') {
    const seen = new Set([start.id])
    const queue: GraphChain[] = [{ vertex: start, steps: [] }]
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const current = queue[cursor]!
      for (const index of graph[direction][current.vertex.id] ?? []) {
        const edge = graph.edges[index]
        if (!edge || !isCall(edge)) { continue }
        const id = direction === 'incoming' ? edge.fromId : edge.toId
        const vertex = vertices.get(id)
        if (!vertex || seen.has(id)) { continue }
        if (current.steps.length === MAX_DEPTH || !visited.has(id) && visited.size >= MAX_VERTICES) {
          truncated = true
          continue
        }
        seen.add(id)
        visited.add(id)
        const steps = direction === 'incoming' ? [edge, ...current.steps] : [...current.steps, edge]
        queue.push({ vertex, steps })
      }
    }
    return queue.slice(1).sort(chainOrder)
  }

  const allCalls = walk(definition, 'outgoing')
  const allConsumers = walk(definition, 'incoming')
  const ranked = [
    ...allCalls.map((chain) => ({ direction: 'call', chain })),
    ...allConsumers.map((chain) => ({ direction: 'consumer', chain })),
  ]
    .sort((a, b) => chainOrder(a.chain, b.chain))
  const selected = ranked.slice(0, MAX_CHAINS)
  const calls = selected.filter(({ direction }) => direction === 'call').map(({ chain }) => chain)
  const consumers = selected.filter(({ direction }) => direction === 'consumer').map(({ chain }) => chain)
  const incoming = (graph.incoming[definition.id] ?? []).map((index) => graph.edges[index]!)
  const outgoing = (graph.outgoing[definition.id] ?? []).map((index) => graph.edges[index]!)
  const directCalls = outgoing.filter(isCall)
  const references = [...incoming, ...outgoing].filter((edge) => !isCall(edge))
  const projects = [...new Set([definition.project, ...selected.map(({ chain }) => chain.vertex.project)])].sort()

  return {
    ...scope,
    status: 'ok',
    definition,
    directCalls: directCalls.slice(0, MAX_CHAINS),
    calls,
    consumers,
    tests: consumers.filter(({ vertex }) => vertex.test),
    references: references.slice(0, MAX_CHAINS),
    projects,
    visited: visited.size,
    truncated: truncated || [ranked, directCalls, references].some(({ length }) => length > MAX_CHAINS),
  }
}
