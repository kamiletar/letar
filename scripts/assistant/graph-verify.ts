import { Client } from '@modelcontextprotocol/client'
import { InMemoryTransport } from '@modelcontextprotocol/server'
import { execFileSync } from 'node:child_process'
import { lstat, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createAssistantMcpServer } from '../../.claude/mcp/assistant-part.ts'
import { GraphStore } from '../../libs/assistant-mcp/src/graph/store.ts'
import { runGraphBuild } from '../../libs/assistant-mcp/src/graph/worker.ts'

interface ExpectedConnection {
  kind: string
  from: readonly [string, number]
  to: readonly [string, number]
  via?: readonly [string, number]
}

export interface VerifiedGraphAnswer {
  snapshot: string
  links: Array<{ kind: string; from: string; to: string; via?: string[] }>
  sources: Array<{ id: string; path: string; from: number }>
}

const scout = 'libs/scout/src/lib/search.ts'
const analytics = 'libs/analytics/src/lib/umami-script.tsx'
const expected: ExpectedConnection[] = [
  { kind: 'call', from: ['libs/scout/src/lib/scout.spec.ts', 134], to: [scout, 134] },
  { kind: 'reexport', from: ['libs/scout/src/index.ts', 44], to: [scout, 134] },
  {
    kind: 'jsx',
    from: ['apps/aira-web/src/app/[locale]/layout.tsx', 131],
    to: [analytics, 34],
    via: ['libs/analytics/src/index.ts', 4],
  },
]

export function checkGraphConnections(
  clients: readonly VerifiedGraphAnswer[][],
  connections: readonly ExpectedConnection[],
) {
  const snapshots = clients.flatMap((answers) => answers.map(({ snapshot }) => snapshot))
  const matches = clients.map((answers) =>
    connections.filter((expectedLink) =>
      answers.some(({ links, sources }) => {
        const byId = new Map(sources.map((source) => [source.id, source]))
        const at = (id: string, [path, from]: readonly [string, number]) =>
          byId.get(id)?.path === path && byId.get(id)?.from === from
        return links.some((link) =>
          link.kind === expectedLink.kind && at(link.from, expectedLink.from) && at(link.to, expectedLink.to)
          && (!expectedLink.via || link.via?.some((id) => at(id, expectedLink.via!)))
        )
      })
    ).length
  )
  return { matches, sameSnapshot: snapshots.length > 0 && new Set(snapshots).size === 1 }
}

function envelope(result: unknown) {
  const content = (result as { content: Array<{ type: string; text?: string }> }).content
  const text = content.find(({ type }) => type === 'text')?.text
  if (!text) { throw new Error('Вызов помощника не вернул текст.') }
  return JSON.parse(text)
}

async function sampleClient(root: string, name: string, graphEnabled: boolean) {
  const server = createAssistantMcpServer({ root, graphEnabled, inferenceEnabled: false })
  const client = new Client({ name, version: '1.0.0' })
  const [left, right] = InMemoryTransport.createLinkedPair()
  const answers: VerifiedGraphAnswer[] = []
  const reasons: string[] = []
  const times: number[] = []
  try {
    await Promise.all([client.connect(left), server.connect(right)])
    for (const [query, path] of [['scout', scout], ['UmamiScript', analytics]] as const) {
      const start = performance.now()
      const result = envelope(
        await client.callTool({
          name: 'find_context',
          arguments: { query, kind: 'code', target: { symbol: query, path } },
        }),
      )
      times.push(Math.round(performance.now() - start))
      const graph = result.data?.graph
      if (graph?.status === 'ready') {
        answers.push({
          snapshot: graph.snapshot,
          links: graph.links,
          sources: result.sources.filter((source: { id?: string }) => source.id),
        })
      } else if (graph?.reason) { reasons.push(graph.reason) }
      else if (graphEnabled) { reasons.push('missing-context') }
      if (!graphEnabled) {
        return {
          answers,
          reasons,
          times,
          fallback: result.status === 'ok' && !graph && result.data.matches.length > 0,
          negative: false,
        }
      }
    }
    const negative = envelope(
      await client.callTool({
        name: 'find_context',
        arguments: { query: ['LetarGraphVerification', 'AbsentTarget'].join(''), kind: 'code' },
      }),
    )
    const status = envelope(await client.callTool({ name: 'assistant_status', arguments: {} }))
    return {
      answers,
      reasons,
      times,
      fallback: false,
      negative: (negative.status === 'missing' && negative.data?.graph?.reason === 'outside-index'
        && status.status === 'disabled'),
    }
  } finally {
    await client.close()
    await server.close()
  }
}

export async function verifyGraph(root: string) {
  const store = new GraphStore(root)
  const snapshot = await store.read()
  if (snapshot.status !== 'ready') { return { status: 'unavailable', reason: snapshot.reason } }
  const paths = await store.paths()
  const startRefresh = performance.now()
  const refresh = await runGraphBuild(root, 'worktree', AbortSignal.timeout(120_000), 'refresh')
  const refreshMs = Math.round(performance.now() - startRefresh)
  const first = await sampleClient(root, 'verify-client-a', true)
  const second = await sampleClient(root, 'verify-client-b', true)
  const ordinary = await sampleClient(root, 'verify-fallback', false)
  const check = checkGraphConnections([first.answers, second.answers], expected)
  const allResults = [...first.answers, ...second.answers]
  const allowed = new Set(snapshot.snapshot.facts.map(({ path }) => path))
  const foreign = allResults.flatMap(({ sources }) => sources).filter(({ path }) => !allowed.has(path)).length
  const imports = snapshot.snapshot.facts.reduce((sum, { facts }) => sum + facts.modules.length, 0)
  const resolved =
    snapshot.snapshot.graph.edges.filter(({ kind }) => kind === 'import' || kind === 'reexport' || kind === 'type')
      .length
  const meta = await readFile(join(dirname(paths.snapshotPath), 'last-build.json'), 'utf8').then(
    (text) => JSON.parse(text),
    () => null,
  )
  const sameVersion = allResults.every(({ snapshot: hash }) => hash === snapshot.snapshot.manifestHash)
  const noReparse = refresh.status === 'ready' && refresh.refresh?.parsed === 0 && !refresh.refresh.published
  const passed = check.matches.every((count) => count === expected.length) && check.sameSnapshot && sameVersion
    && noReparse
    && first.negative && second.negative && ordinary.fallback && foreign === 0 && !!snapshot.snapshot.coverage
  const report = {
    status: passed ? 'ready' : 'unavailable',
    revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    manifestHash: snapshot.snapshot.manifestHash,
    ...check,
    sameVersion,
    noReparse,
    foreign,
    negative: [first.negative, second.negative],
    fallback: ordinary.fallback,
    clientReasons: [first.reasons, second.reasons],
    clientQueryMs: [first.times, second.times],
    buildMs: meta?.manifestHash === snapshot.snapshot.manifestHash ? meta.elapsedMs : null,
    refreshMs,
    coverage: snapshot.snapshot.coverage,
    imports: { seen: imports, resolved, share: imports ? resolved / imports : 0 },
    indexBytes: (await lstat(paths.snapshotPath)).size,
  }
  await writeFile(join(dirname(paths.snapshotPath), 'verification.json'), JSON.stringify(report, null, 2) + '\n', {
    mode: 0o600,
  })
  return report
}
