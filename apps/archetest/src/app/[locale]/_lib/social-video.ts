import type { albumFrames } from './social-album'

export type VideoFrames = ReturnType<typeof albumFrames>

export function videoTimeline(frames: VideoFrames) {
  let end = 0
  return frames.map((frame) => {
    const start = end
    // В обеих локалях оставляем время на длинные слова, паузу между сценами и чтение адреса.
    const seconds = Math.max(2.8, 1 + frame.text.length / 15, 1 + frame.text.split(' ').length / 3)
    end += Math.ceil(seconds * 10) / 10 + (frame.address ? 1.2 : 0)
    return { frame, start, end }
  })
}

export function videoMoment(scenes: ReturnType<typeof videoTimeline>, seconds: number, motion: boolean) {
  const index = scenes.findLastIndex(({ start }) => start <= seconds)
  if (!motion) { return { index, opacity: 1, offset: 0 } }
  const { start, end } = scenes[index]
  const before = index === 0 ? 1 : seconds - start
  const after = index === scenes.length - 1 ? 1 : end - seconds
  const opacity = Math.min(1, before / 0.32, after / 0.32)
  // Медленный непрерывный проход с плавным ускорением на стыках.
  const travel = scenes.slice(1).reduce((sum, scene) => {
    const t = Math.max(0, Math.min(1, (seconds - scene.start + 1) / 2))
    return sum + t * t * (3 - 2 * t)
  }, 0)
  return { index, opacity, offset: 8 * seconds + 72 * travel }
}
