import { WATCH_POLICY } from '@letar/folder-scan/season'
import type { History } from './history'
import { seekTarget } from './watch'

export type PositionStore = {
  id: string
  history?: History | null
  persist?: () => Promise<boolean>
}

/** Один экземпляр на показ серии. После выхода события старого плеера больше не пишут историю. */
export function createPosition({ id, history, persist, display, onFailure }: PositionStore & {
  display: (time: number) => void
  onFailure: () => void
}) {
  let duration = 0
  let time = 0
  let savedAt = -Infinity
  let pending: number | undefined
  let closed = false
  let finished = false

  function flush() {
    if (closed || !history || !persist) { return }
    savedAt = Date.now()
    if (duration > 0) { history.save(id, time, duration, savedAt) }
    void persist().catch(onFailure)
  }
  function update(seconds: number) {
    time = seconds
    display(time)
  }
  function seek(seconds: number, sendSeek: (target: number) => void) {
    if (closed || !duration) { return }
    finished = false
    pending = seekTarget(seconds, duration)
    update(pending)
    sendSeek(pending)
  }
  return {
    flush,
    seek,
    load(seconds: number, restart: boolean, sendSeek: (target: number) => void) {
      if (closed || !(seconds > 0)) { return false }
      const first = !duration
      duration = seconds
      if (first && !restart) {
        const resume = history?.resume(id) ?? 0
        if (resume > 0 && resume < duration) { seek(resume, sendSeek) }
      }
      return first
    },
    progress(seconds: number) {
      if (closed || !duration || finished || pending !== undefined) { return }
      update(seconds)
      if (Date.now() - savedAt >= WATCH_POLICY.saveInterval) { flush() }
    },
    confirm({ seekTime, currentTime }: { seekTime: number; currentTime: number }) {
      // Android возвращает цель команды как Float. Ответ предыдущей перемотки может прийти позже.
      if (closed || pending === undefined || Math.fround(seekTime) !== Math.fround(pending)) { return }
      pending = undefined
      update(currentTime)
      flush()
    },
    interrupt(seconds: number) {
      if (closed) { return }
      if (!finished && pending === undefined) { update(seconds) }
      flush()
    },
    finish() {
      if (closed) { return }
      pending = undefined
      finished = true
      update(duration)
      flush()
    },
    leave() {
      if (!finished) { flush() }
      closed = true
    },
  }
}
