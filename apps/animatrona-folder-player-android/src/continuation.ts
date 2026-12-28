export function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
}
type Episode = { id: string; episodeNumber: number | null; season: number | null; isBonus: boolean }

export function nextEpisode<T extends Episode>(episodes: readonly T[], id: string) {
  const index = episodes.findIndex((e) => e.id === id)
  const from = episodes[index], to = episodes[index + 1]
  if (
    !from || !to || from.isBonus || to.isBonus || from.episodeNumber === null || from.season !== to.season
    || to.episodeNumber !== from.episodeNumber + 1
  ) { return }
  return to
}

export const NEXT_SECONDS = 10

function everySecond(fn: () => void) {
  const handle = setInterval(fn, 1000)
  return () => clearInterval(handle)
}

export function countdown(play: () => void, update: (value: number) => void, schedule = everySecond) {
  let remaining = NEXT_SECONDS
  let active = true
  const stop = schedule(() => {
    if (!active) { return }
    remaining--
    if (remaining > 0) { update(remaining) }
    else {
      cancel()
      play()
    }
  })
  function cancel() {
    if (!active) { return }
    active = false
    stop()
  }
  return cancel
}
