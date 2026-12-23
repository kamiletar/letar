import { setTimeout as wait } from 'node:timers/promises'
import type { GraphBuildResult } from './worker.js'

export type GraphRefreshResult = GraphBuildResult | { status: 'unavailable'; reason: 'timeout'; hint: 'manual-build' }

interface RefreshOptions {
  timeoutMs?: number
  work?: (signal: AbortSignal) => Promise<GraphBuildResult>
}

interface Flight {
  controller: AbortController
  promise: Promise<GraphRefreshResult>
  subscribers: number
}

const cancelled = { status: 'unavailable', reason: 'cancelled' } as const
const timedOut = { status: 'unavailable', reason: 'timeout', hint: 'manual-build' } as const

/** Координирует обновление одного worktree. В простое нет таймеров и процессов. */
export function createGraphRefresher(root: string, options: RefreshOptions = {}) {
  let active: Flight | undefined
  let closed = false
  const work = options.work ?? (async (signal: AbortSignal) => {
    const { runGraphBuild } = await import('./worker.js')
    return runGraphBuild(root, 'worktree', signal, 'refresh')
  })

  async function update(controller: AbortController): Promise<GraphRefreshResult> {
    const { signal } = controller
    const deadline = setTimeout(() => controller.abort('deadline'), options.timeoutMs ?? 2000)
    try {
      while (!signal.aborted) {
        const result = await work(signal)
        if (result.status !== 'busy' && !signal.aborted) { return result }
        if (!signal.aborted) { await wait(50, undefined, { signal }) }
      }
    } catch {
      if (!signal.aborted) { return { status: 'unavailable', reason: 'worker' } }
    } finally {
      clearTimeout(deadline)
    }
    return signal.reason === 'deadline' ? timedOut : cancelled
  }

  async function ensureGraph(signal?: AbortSignal): Promise<GraphRefreshResult> {
    if (closed || signal?.aborted) { return cancelled }
    if (active?.controller.signal.aborted) { await active.promise }
    if (closed || signal?.aborted) { return cancelled }
    if (!active) {
      const controller = new AbortController()
      const flight: Flight = {
        controller,
        promise: update(controller).finally(() => {
          if (active === flight) { active = undefined }
        }),
        subscribers: 0,
      }
      active = flight
    }
    const flight = active
    flight.subscribers++
    let stop: (() => void) | undefined
    try {
      if (!signal) { return await flight.promise }
      const aborted = new Promise<typeof cancelled>((resolve) => {
        stop = () => resolve(cancelled)
        signal.addEventListener('abort', stop, { once: true })
        if (signal.aborted) { stop() }
      })
      return await Promise.race([flight.promise, aborted])
    } finally {
      if (stop) { signal?.removeEventListener('abort', stop) }
      flight.subscribers--
      if (!flight.subscribers && active === flight) { flight.controller.abort() }
    }
  }

  return {
    ensureGraph,
    close() {
      closed = true
      active?.controller.abort()
      return active?.promise
    },
  }
}
