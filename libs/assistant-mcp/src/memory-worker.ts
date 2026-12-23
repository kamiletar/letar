import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import type { DecisionRequest } from './memory.js'
import type { AssistantToolResult } from './result.js'
import type { TaskParser } from './task-lookup.js'

interface WorkerInput {
  kind: 'memory'
  root: string
  parserUrl: string
  request: DecisionRequest
}

const unavailable = (): AssistantToolResult => ({ status: 'unavailable', data: null, sources: [] })

/** Индексация архива и поиск выполняются в отдельном потоке. */
export function createDecisionSearch(root: string, parserUrl: string) {
  let running = false
  return async (request: DecisionRequest, signal: AbortSignal) => {
    if (running || signal.aborted) { return unavailable() }
    running = true
    let worker: Worker | undefined
    try {
      const current = new Worker(new URL('./memory-worker.ts', import.meta.url), {
        workerData: { kind: 'memory', root, request, parserUrl } satisfies WorkerInput,
      })
      worker = current
      return await new Promise<AssistantToolResult>((resolve) => {
        const stop = () => finish(unavailable())
        const finish = (result: AssistantToolResult) => {
          clearTimeout(deadline)
          signal.removeEventListener('abort', stop)
          resolve(result)
        }
        const deadline = setTimeout(stop, 8000)
        current.once('message', finish)
        current.once('error', stop)
        current.once('exit', stop)
        signal.addEventListener('abort', stop, { once: true })
        if (signal.aborted) { stop() }
      })
    } catch {
      return unavailable()
    } finally {
      await worker?.terminate().catch(() => undefined)
      running = false
    }
  }
}

if (!isMainThread && parentPort && (workerData as WorkerInput | undefined)?.kind === 'memory') {
  const { root, request, parserUrl } = workerData as WorkerInput
  const { createArchiveMemory } = await import('./memory.js')
  const parser: TaskParser = await import(parserUrl)
  parentPort.postMessage(await createArchiveMemory(root, parser)(request).catch(unavailable))
  parentPort.close()
}
