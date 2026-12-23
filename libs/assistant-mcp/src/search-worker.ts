import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import type { ContextRequest, ContextSearch } from './context.js'

interface WorkerInput {
  kind: 'search'
  root: string
  request: ContextRequest
}

const unavailable = (): ContextSearch => ({ matches: [], incomplete: true, truncated: false })

/** Запускает не более одного поиска одновременно на один экземпляр MCP. */
export function createBaseSearch(root: string) {
  let running = false
  return async (request: ContextRequest, signal?: AbortSignal) => {
    if (running || signal?.aborted) { return unavailable() }
    running = true
    let worker: Worker | undefined
    try {
      const current = new Worker(new URL('./search-worker.ts', import.meta.url), {
        workerData: { kind: 'search', root, request } satisfies WorkerInput,
      })
      worker = current
      return await new Promise<ContextSearch>((resolve) => {
        let cancelled: ReturnType<typeof setTimeout> | undefined
        const stop = () => {
          current.postMessage('abort')
          cancelled ??= setTimeout(() => finish(unavailable()), 250)
        }
        const finish = (result: ContextSearch) => {
          clearTimeout(deadline)
          clearTimeout(cancelled)
          signal?.removeEventListener('abort', stop)
          resolve(result)
        }
        const deadline = setTimeout(stop, 6000)
        current.once('message', (result: ContextSearch) => finish(cancelled ? unavailable() : result))
        current.once('error', () => finish(unavailable()))
        current.once('exit', () => finish(unavailable()))
        signal?.addEventListener('abort', stop, { once: true })
        if (signal?.aborted) { stop() }
      })
    } catch {
      return unavailable()
    } finally {
      await worker?.terminate().catch(() => undefined)
      running = false
    }
  }
}

if (!isMainThread && parentPort && (workerData as WorkerInput | undefined)?.kind === 'search') {
  const port = parentPort
  const controller = new AbortController()
  port.once('message', () => controller.abort())
  const { searchBase } = await import('./context.js')
  const { root, request } = workerData as WorkerInput
  port.postMessage(await searchBase(root, request, { signal: controller.signal }).catch(unavailable))
  port.close()
}
