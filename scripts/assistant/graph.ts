import { writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { type GraphNamespace, GraphStore } from '../../libs/assistant-mcp/src/graph/store.js'
import { graphSnapshotSummary, runGraphBuild } from '../../libs/assistant-mcp/src/graph/worker.js'

const [command, ...flags] = process.argv.slice(2)
if (
  !['build', 'status', 'verify'].includes(command ?? '') || flags.some((flag) => flag !== '--fixture')
  || flags.length > 1
  || command === 'verify' && flags.length
) {
  console.error('Использование: bun scripts/assistant/graph.ts build|status [--fixture] или verify')
  process.exitCode = 2
} else {
  const root = process.cwd()
  const namespace: GraphNamespace = flags.includes('--fixture') ? 'fixture' : 'worktree'
  const store = new GraphStore(root, namespace)
  const start = performance.now()
  const result = command === 'status'
    ? graphSnapshotSummary(await store.read())
    : command === 'verify'
    ? await (await import('./graph-verify.ts')).verifyGraph(root)
    : await runGraphBuild(root, namespace, AbortSignal.timeout(120_000))
  if (command === 'build' && result.status === 'ready' && 'manifestHash' in result) {
    const { snapshotPath } = await store.paths()
    await writeFile(
      join(dirname(snapshotPath), 'last-build.json'),
      JSON.stringify({
        manifestHash: result.manifestHash,
        elapsedMs: Math.round(performance.now() - start),
      }),
      { mode: 0o600 },
    )
  }
  console.log(JSON.stringify(result))
  process.exitCode = result.status === 'ready' ? 0 : 1
}
