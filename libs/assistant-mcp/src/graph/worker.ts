import { createHash } from 'node:crypto'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import type { GraphLookupResult } from '../context-graph.js'
import { GRAPH_EDGE_VERSION, linkGraph } from './edges.js'
import { type GraphImpactTarget, impact } from './impact.js'
import { GRAPH_POLICY_VERSION, type GraphManifest, graphManifest } from './manifest.js'
import {
  GRAPH_SNAPSHOT_VERSION,
  type GraphLease,
  graphManifestHash,
  type GraphNamespace,
  type GraphReadResult,
  type GraphSnapshot,
  GraphStore,
} from './store.js'
import { GRAPH_FACT_VERSION } from './versions.js'

interface BuildData {
  root: string
  namespace: GraphNamespace
  owner: GraphLease
  mode: 'build' | 'refresh'
  target?: GraphImpactTarget
}

export type GraphBuildResult =
  | {
    status: 'ready'
    version: number
    manifestHash: string
    files: number
    nodes: number
    edges: number
    incomplete: boolean
    refresh?: { parsed: number; reused: number; published: boolean }
    lookup?: Extract<GraphLookupResult, { status: 'ready' }>
  }
  | { status: 'busy' }
  | {
    status: 'unavailable'
    reason: 'missing' | 'corrupt' | 'version' | 'filesystem' | 'changed' | 'worker' | 'cancelled'
  }

export function graphSnapshotSummary(
  result: Extract<GraphReadResult, { status: 'ready' }>,
): Extract<GraphBuildResult, { status: 'ready' }>
export function graphSnapshotSummary(result: GraphReadResult): GraphBuildResult
export function graphSnapshotSummary(result: GraphReadResult): GraphBuildResult {
  if (result.status !== 'ready') { return result }
  const { snapshot } = result
  return {
    status: 'ready',
    version: snapshot.version,
    manifestHash: snapshot.manifestHash,
    files: snapshot.facts.length,
    nodes: snapshot.graph.vertices.length,
    edges: snapshot.graph.edges.length,
    incomplete: snapshot.graph.incomplete,
  }
}

async function buildInput(root: string, namespace: GraphNamespace) {
  if (namespace === 'worktree') { return graphManifest(root) }
  const { default: fixture } = await import('./fixture.test-data.json')
  const sources = new Map(
    Object.entries(fixture.files).filter(([path]) => !path.endsWith('.json')).sort(([a], [b]) =>
      a < b ? -1 : Number(a > b)
    ),
  )
  const manifest: GraphManifest = {
    policyVersion: GRAPH_POLICY_VERSION,
    files: [...sources].map(([path, body]) => ({ path, sha256: createHash('sha256').update(body).digest('hex') })),
    packages: [{ name: '@letar/demo', root: 'libs/demo', entries: { '.': 'libs/demo/src/index.ts' } }, {
      name: '@letar/other',
      root: 'libs/other',
      entries: { '.': 'libs/other/src/widget.ts' },
    }],
    skipped: { submodule: 0, index: 0, policy: 0, unsafe: 0, oversize: 0, unreadable: 0, changed: 0 },
    incomplete: false,
  }
  return { sources, manifest }
}

function lookupSnapshot(
  summary: Extract<GraphBuildResult, { status: 'ready' }>,
  snapshot: GraphSnapshot,
  target?: GraphImpactTarget,
) {
  if (!target) { return summary }
  const result = impact(snapshot.graph, target)
  const points = result.status === 'ask' ? result.candidates : result.status === 'ok' ? [result.definition] : []
  const edges = result.status === 'ok'
    ? [
      ...result.references,
      ...result.directCalls,
      ...[...result.consumers, ...result.calls].flatMap(({ steps }) => steps),
    ]
    : []
  const paths = new Set(
    [...points, ...edges.flatMap(({ from, to, via }) => [from, to, ...via])].map(({ path }) => path),
  )
  const fingerprints = snapshot.facts.filter(({ path }) => paths.has(path)).map(({ path, sha256 }) => ({
    path,
    sha256,
  }))
  return {
    ...summary,
    lookup: {
      status: 'ready' as const,
      manifestHash: summary.manifestHash,
      result,
      fingerprints,
      refresh: summary.refresh,
    },
  }
}

async function buildSnapshot({ root, namespace, owner, mode, target }: BuildData): Promise<GraphBuildResult> {
  const store = new GraphStore(root, namespace)
  const [{ manifest, sources }, cached] = await Promise.all([
    buildInput(root, namespace),
    mode === 'refresh' ? store.read() : undefined,
  ])
  if (manifest.skipped.changed || manifest.skipped.unreadable && sources.size === 0) {
    return { status: 'unavailable', reason: 'changed' }
  }
  const manifestHash = graphManifestHash(manifest)
  const compatible = cached?.status === 'ready' && cached.snapshot.policyVersion === manifest.policyVersion
      && cached.snapshot.analyzerVersion === GRAPH_FACT_VERSION
      && cached.snapshot.graph.version === GRAPH_EDGE_VERSION
    ? cached.snapshot
    : undefined
  if (compatible?.manifestHash === manifestHash) {
    return lookupSnapshot(
      {
        ...graphSnapshotSummary({ status: 'ready', snapshot: compatible }),
        refresh: { parsed: 0, reused: compatible.facts.length, published: false },
      },
      compatible,
      target,
    )
  }
  const { extractFacts } = await import('./symbols.js')
  const oldFacts = new Map(compatible?.facts.map((entry) => [entry.path, entry]))
  let reused = 0
  const facts = manifest.files.map(({ path, sha256 }) => {
    const previous = oldFacts.get(path)
    if (previous?.sha256 === sha256 && previous.facts?.version === GRAPH_FACT_VERSION && previous.facts.path === path) {
      reused++
      return previous
    }
    return { path, sha256, facts: extractFacts({ path, body: sources.get(path)! }) }
  })
  const graph = linkGraph(manifest, facts.map((entry) => entry.facts))
  const snapshot: GraphSnapshot = {
    version: GRAPH_SNAPSHOT_VERSION,
    analyzerVersion: GRAPH_FACT_VERSION,
    policyVersion: manifest.policyVersion,
    manifestHash,
    facts,
    graph,
    coverage: { allowed: manifest.files.length, packages: manifest.packages.length, skipped: manifest.skipped },
  }
  const published = await store.publish(
    owner,
    snapshot,
    async () => graphManifestHash((await buildInput(root, namespace)).manifest) === manifestHash,
  )
  if (!published) { return { status: 'unavailable', reason: 'changed' } }
  const summary = graphSnapshotSummary({ status: 'ready', snapshot })
  return mode === 'build'
    ? summary
    : lookupSnapshot({ ...summary, refresh: { parsed: facts.length - reused, reused, published } }, snapshot, target)
}

/** Владелец блокировки завершает свой поток и освобождает временный файл при отмене. */
export async function runGraphBuild(
  root: string,
  namespace: GraphNamespace,
  signal?: AbortSignal,
  mode: BuildData['mode'] = 'build',
  target?: GraphImpactTarget,
): Promise<GraphBuildResult> {
  if (signal?.aborted) { return { status: 'unavailable', reason: 'cancelled' } }
  const store = new GraphStore(root, namespace)
  const lock = await store.acquire()
  if (lock.status !== 'owned') {
    return lock.status === 'busy'
      ? { status: 'busy' }
      : { status: 'unavailable', reason: 'filesystem' }
  }
  let worker: Worker | undefined
  try {
    if (signal?.aborted) { return { status: 'unavailable', reason: 'cancelled' } }
    const current = new Worker(new URL('./worker.ts', import.meta.url), {
      workerData: { root, namespace, owner: lock.owner, mode, target } satisfies BuildData,
    })
    worker = current
    return await new Promise<GraphBuildResult>((resolve) => {
      const cancel = () => resolve({ status: 'unavailable', reason: 'cancelled' })
      const cleanup = () => signal?.removeEventListener('abort', cancel)
      current.once('message', (result: GraphBuildResult) => {
        cleanup()
        resolve(result)
      })
      current.once('error', () => {
        cleanup()
        resolve({ status: 'unavailable', reason: 'worker' })
      })
      current.once('exit', () => {
        cleanup()
        resolve({ status: 'unavailable', reason: 'worker' })
      })
      signal?.addEventListener('abort', cancel, { once: true })
      if (signal?.aborted) { cancel() }
    })
  } catch {
    return { status: 'unavailable', reason: 'worker' }
  } finally {
    await worker?.terminate().catch(() => undefined)
    await store.release(lock.owner).catch(() => undefined)
  }
}

if (!isMainThread && parentPort) {
  const port = parentPort
  const result = await buildSnapshot(workerData as BuildData).catch((): GraphBuildResult => ({
    status: 'unavailable',
    reason: 'worker',
  }))
  port.postMessage(result)
  port.close()
}
