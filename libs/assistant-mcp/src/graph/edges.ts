import { posix } from 'node:path'
import { type GraphManifest, graphModulePath } from './manifest.js'
import type { GraphDefinition, GraphFacts, GraphModuleReference, GraphPosition, GraphUnknown } from './symbols.js'

export const GRAPH_EDGE_VERSION = 1

export interface GraphPoint extends GraphPosition {
  path: string
  name: string
}

export interface GraphVertex extends GraphPoint {
  id: string
  project: string
  test: boolean
  kind: GraphDefinition['kind'] | 'file'
}

export interface GraphEdge {
  kind: 'import' | 'reexport' | 'type' | 'call' | 'jsx'
  from: GraphPoint
  to: GraphPoint
  fromId: string
  toId: string
  resolution: 'local' | 'relative' | 'package'
  via: GraphPoint[]
}

export interface GraphUnresolved extends GraphPoint {
  reason: GraphUnknown['reason'] | 'outside-manifest' | 'missing-export' | 'ambiguous'
}

export interface LinkedGraph {
  version: number
  vertices: GraphVertex[]
  edges: GraphEdge[]
  incoming: Record<string, number[]>
  outgoing: Record<string, number[]>
  unknown: GraphUnresolved[]
  incomplete: boolean
}

interface PackageTarget {
  path: string
  resolution: 'relative' | 'package'
}

interface ExportTarget {
  vertex: GraphVertex
  via: GraphPoint[]
  typeOnly: boolean
}

export function graphOrder(a: string, b: string) {
  return a < b ? -1 : Number(a > b)
}

export function graphPointOrder(a: GraphPoint, b: GraphPoint) {
  return graphOrder(a.path, b.path) || a.line - b.line || a.column - b.column || graphOrder(a.name, b.name)
}

const normalize = (path: string) => path.replaceAll('\\', '/')
const fileId = (path: string) => JSON.stringify([path])
const point = (path: string, name: string, { line, column }: GraphPosition): GraphPoint => ({
  path,
  name,
  line,
  column,
})

function vertex(path: string, definition?: GraphDefinition): GraphVertex {
  const parts = path.split('/')
  return {
    ...point(path, definition?.name ?? '', definition ?? { line: 1, column: 1 }),
    id: definition?.id ?? fileId(path),
    project: parts.slice(0, 2).join('/'),
    test: parts.includes('__tests__') || /\.(?:spec|test)\.[cm]?[jt]sx?$/i.test(path),
    kind: definition?.kind ?? 'file',
  }
}

function moduleResolver(manifest: Pick<GraphManifest, 'files' | 'packages'>) {
  const paths = new Set(manifest.files.map(({ path }) => normalize(path)))
  const packages = new Map<string, GraphManifest['packages']>()
  for (const asset of manifest.packages) {
    const entries = packages.get(asset.name) ?? []
    entries.push(asset)
    packages.set(asset.name, entries)
  }
  function resolveModule(from: string, specifier: string): PackageTarget | undefined {
    const name = normalize(specifier)
    if (/^\.{1,2}\//.test(name)) {
      const path = graphModulePath(posix.normalize(posix.join(posix.dirname(from), name)), paths)
      return path ? { path, resolution: 'relative' } : undefined
    }
    const parts = name.split('/')
    const prefix = parts[0]?.startsWith('@') ? 2 : 1
    const candidates = packages.get(parts.slice(0, prefix).join('/'))
    if (candidates?.length !== 1) { return undefined }
    const subpath = parts.slice(prefix).join('/')
    const entry = candidates[0]!.entries[subpath ? `./${subpath}` : '.']
    const path = entry && normalize(entry)
    return path && paths.has(path) ? { path, resolution: 'package' } : undefined
  }
  return { paths, resolveModule }
}

/** Связывает только вершины проверенного перечня и сохраняет доказательства реэкспортов. */
export function linkGraph(
  manifest: Pick<GraphManifest, 'files' | 'packages'> & { incomplete?: boolean },
  inputs: readonly GraphFacts[],
): LinkedGraph {
  const { paths, resolveModule } = moduleResolver(manifest)
  const facts = inputs.filter(({ path }) => paths.has(normalize(path))).map((entry) => ({
    ...entry,
    path: normalize(entry.path),
  }))
    .sort((a, b) => graphOrder(a.path, b.path))
  const byPath = new Map(facts.map((entry) => [entry.path, entry]))
  const vertices = new Map<string, GraphVertex>()
  for (const entry of facts) {
    for (const definition of [undefined, ...entry.definitions]) {
      const item = vertex(entry.path, definition)
      vertices.set(item.id, item)
    }
  }

  const exportCache = new Map<string, ExportTarget[]>()
  const exportLimit = 64
  let exportTruncated = false

  function resolveExports(
    path: string,
    name: string,
    stack: Set<string>,
    budget: { remaining: number; exhausted: boolean },
  ): ExportTarget[] {
    const key = JSON.stringify([path, name])
    const entry = byPath.get(path)
    if (!entry || stack.has(key)) { return [] }
    if (--budget.remaining < 0 || stack.size >= exportLimit) {
      budget.exhausted = true
      return []
    }
    const results: ExportTarget[] = []
    for (const item of entry.exports.filter((item) => item.name === name && item.target)) {
      const target = vertices.get(item.target!)
      if (target) { results.push({ vertex: target, via: [], typeOnly: item.typeOnly }) }
    }
    const named = entry.modules.filter((item) => item.kind === 'reexport' && item.local === name)
    const aliases = named.length || results.length || name === 'default'
      ? named
      : entry.modules.filter((item) => item.kind === 'reexport' && item.local === '*' && item.imported === '*')
    stack.add(key)
    for (const item of aliases) {
      if (budget.exhausted) { break }
      const target = resolveModule(path, item.specifier)
      if (!target) { continue }
      const via = point(path, item.local, item)
      const file = item.local !== '*' && item.imported === '*' ? vertices.get(fileId(target.path)) : undefined
      if (file) {
        results.push({ vertex: file, via: [via], typeOnly: item.typeOnly })
        continue
      }
      for (const candidate of resolveExports(target.path, item.local === '*' ? name : item.imported, stack, budget)) {
        results.push({
          vertex: candidate.vertex,
          via: [via, ...candidate.via],
          typeOnly: item.typeOnly || candidate.typeOnly,
        })
      }
    }
    stack.delete(key)
    const unique = new Map<string, ExportTarget>()
    for (const result of results.sort((a, b) => a.via.length - b.via.length)) {
      const key = JSON.stringify([result.vertex.id, result.typeOnly])
      if (!unique.has(key)) { unique.set(key, result) }
    }
    return [...unique.values()]
  }

  function exported(path: string, name: string) {
    const key = JSON.stringify([path, name])
    const cached = exportCache.get(key)
    if (cached) { return cached }
    const budget = { remaining: 1024, exhausted: false }
    const candidates = resolveExports(path, name, new Set(), budget)
    exportTruncated ||= budget.exhausted
    const value = budget.exhausted ? [] : candidates
    exportCache.set(key, value)
    return value
  }

  const edges: GraphEdge[] = []
  const unknown: GraphUnresolved[] = []

  function linkModule(from: GraphPoint, fromId: string, module: GraphModuleReference, kind: GraphEdge['kind']) {
    const destination = resolveModule(from.path, module.specifier)
    if (!destination) {
      unknown.push({ ...from, reason: 'outside-manifest' })
      return
    }
    const runtime = kind === 'call' || kind === 'jsx'
    const directFile = !module.imported || module.imported === '*'
    const destinationFile = directFile ? vertices.get(fileId(destination.path)) : undefined
    const candidates = destinationFile
      ? [{ vertex: destinationFile, via: [], typeOnly: false }]
      : exported(destination.path, module.imported).filter(({ typeOnly }) => !runtime || !typeOnly)
    const unique = new Set(candidates.map(({ vertex }) => vertex.id))
    const best = candidates.find(({ typeOnly }) => !typeOnly) ?? candidates[0]
    if (
      unique.size !== 1 || !best
      || runtime && (module.typeOnly || best.typeOnly || best.vertex.kind === 'file' || best.vertex.kind === 'type')
    ) {
      unknown.push({ ...from, reason: unique.size > 1 ? 'ambiguous' : 'missing-export' })
      return
    }
    const { vertex: target, via } = best
    edges.push({
      kind: module.typeOnly || best.typeOnly ? 'type' : kind,
      from,
      to: point(target.path, target.name, target),
      fromId,
      toId: target.id,
      resolution: destination.resolution,
      via,
    })
  }

  for (const entry of facts) {
    for (const module of entry.modules) {
      linkModule(point(entry.path, module.local, module), fileId(entry.path), module, module.kind)
    }
    for (const reference of entry.references) {
      const from = point(entry.path, reference.context, reference)
      const fromId = reference.contextId ?? fileId(entry.path)
      if (reference.module) { linkModule(from, fromId, reference.module, reference.kind) }
      else {
        const target = reference.target && vertices.get(reference.target)
        if (target) {
          edges.push({
            kind: reference.kind,
            from,
            to: point(target.path, target.name, target),
            fromId,
            toId: target.id,
            resolution: 'local',
            via: [],
          })
        }
      }
    }
    for (const issue of entry.unknown) {
      unknown.push({ ...point(entry.path, issue.context, issue), reason: issue.reason })
    }
  }

  edges.sort((a, b) => graphPointOrder(a.from, b.from) || graphPointOrder(a.to, b.to) || graphOrder(a.kind, b.kind))
  unknown.sort((a, b) => graphPointOrder(a, b) || graphOrder(a.reason, b.reason))
  const incoming: Record<string, number[]> = Object.create(null)
  const outgoing: Record<string, number[]> = Object.create(null)
  edges.forEach(({ fromId, toId }, index) => {
    const outgoingEdges = outgoing[fromId] ??= []
    const incomingEdges = incoming[toId] ??= []
    outgoingEdges.push(index)
    incomingEdges.push(index)
  })
  return {
    version: GRAPH_EDGE_VERSION,
    vertices: [...vertices.values()].sort(graphPointOrder),
    edges,
    incoming,
    outgoing,
    unknown,
    incomplete: Boolean(manifest.incomplete) || unknown.length > 0 || exportTruncated || paths.size !== facts.length,
  }
}
