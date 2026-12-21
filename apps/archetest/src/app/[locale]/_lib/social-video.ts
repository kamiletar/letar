import { type albumFrames, albumFrameText } from './social-album'

export type VideoFrames = ReturnType<typeof albumFrames>

export function videoTimeline(frames: VideoFrames) {
  let end = 0
  return frames.map((frame) => {
    const start = end
    const text = albumFrameText(frame)
    // В обеих локалях оставляем время на длинные слова, паузу между сценами и чтение адреса.
    const seconds = Math.max(2.8, 1 + text.length / 15, 1 + text.split(' ').length / 3)
    end += Math.ceil(seconds * 10) / 10 + (frame.address ? 1.2 : 0)
    return { frame, start, end }
  })
}

export function videoMoment(scenes: ReturnType<typeof videoTimeline>, seconds: number, motion: boolean) {
  const index = scenes.findLastIndex(({ start }) => start <= seconds)
  if (!motion) { return { index, offset: 0 } }
  // Медленный непрерывный проход с плавным ускорением на стыках.
  const travel = scenes.slice(1).reduce((sum, scene) => {
    const t = Math.max(0, Math.min(1, (seconds - scene.start + 1) / 2))
    return sum + t * t * (3 - 2 * t)
  }, 0)
  return { index, offset: 8 * seconds + 72 * travel }
}
