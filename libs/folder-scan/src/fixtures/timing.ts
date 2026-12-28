/** Центр движется на 200 пикселей в секунду и останавливается через две секунды. */
export function referenceFrame(ms: number) {
  return { x: Math.round(100 + Math.min(ms, 2000) / 5), y: 180, flash: ms >= 80 && ms < 160 }
}
export function assBoundary(ms: number) {
  const cs = Math.floor(ms / 10)
  const pad = (n: number) => String(n).padStart(2, '0')
  return Math.floor(cs / 360000) + ':' + pad(Math.floor(cs / 6000) % 60) + ':' + pad(Math.floor(cs / 100) % 60) + '.'
    + pad(cs % 100)
}
export function compareTiming(times: number[], actual: ReturnType<typeof referenceFrame>[]) {
  if (!times.length || times.length !== actual.length) { throw new Error('Проверьте число кадров') }
  let maxPx = 0, misses = 0
  times.forEach((ms, i) => {
    const e = referenceFrame(ms)
    maxPx = Math.max(maxPx, Math.hypot(actual[i].x - e.x, actual[i].y - e.y))
    if (e.flash !== actual[i].flash) { misses++ }
  })
  return { maxPx, misses }
}
