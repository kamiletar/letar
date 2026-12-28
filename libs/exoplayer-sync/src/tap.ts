interface TapPlayer {
  currentTime: number
  duration: number
  onSeek: (time: number) => void
  onTogglePlay: () => void
  onToggleControls: () => void
  feedback: (delta: number) => void
  hide: () => void
}

const DELAY = 300
const STEP = 10
/** Одна серия касаний на экземпляр плеера. Повторный seek не ждёт обновления прогресса. */
export function createPlayerTaps() {
  let last: { zone: number; at: number; base: number; steps: number } | undefined
  let single: ReturnType<typeof setTimeout> | undefined
  let indicator: ReturnType<typeof setTimeout> | undefined
  function begin() {
    clearTimeout(single)
    single = undefined
  }
  function reset() {
    begin()
    clearTimeout(indicator)
    indicator = undefined
    last = undefined
  }
  function release(x: number, width: number, now: number, p: TapPlayer) {
    begin()
    const zone = x < width / 3 ? -1 : x > width * 2 / 3 ? 1 : 0
    if (!last || last.zone !== zone || now - last.at >= DELAY || now < last.at) {
      last = { zone, at: now, base: p.currentTime, steps: 0 }
      single = setTimeout(() => {
        last = undefined
        p.onToggleControls()
      }, DELAY)
      return
    }
    if (!zone) {
      last = undefined
      p.onTogglePlay()
      return
    }
    if (p.duration <= 0) {
      last = undefined
      return
    }
    if (!last.steps) { last.base = p.currentTime }
    last.at = now
    last.steps++
    const target = Math.max(0, Math.min(p.duration, last.base + zone * last.steps * STEP))
    p.onSeek(target)
    clearTimeout(indicator)
    p.feedback(Math.round(target - last.base))
    indicator = setTimeout(p.hide, 800)
  }
  return { begin, release, reset }
}
