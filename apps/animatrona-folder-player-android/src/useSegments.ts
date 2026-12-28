import { type Chapter, type Interval, resolveSegments, type Segments } from '@letar/folder-scan/season'
import { useEffect, useState } from 'react'
import { NativeModules } from 'react-native'

const reader: {
  chapters(path: string): Promise<Chapter[]>
  detectSegment(path: string, reference: string, intro: boolean, duration: number): Promise<Interval | null>
  cancelSegments(): void
} = NativeModules.SeasonFolder

/** Watch перемонтируется при смене серии. Поиск не задерживает запуск видео. */
export function useSegments(id: string, reference: string | undefined, duration: number) {
  const [segments, setSegments] = useState(() => resolveSegments([], 0))
  useEffect(() => {
    if (!duration) { return }
    let active = true
    async function read() {
      const chapters = await reader.chapters(id)
      if (!active) { return }
      const marked = resolveSegments(chapters, duration)
      setSegments(marked)
      if (!reference || duration < 480) { return }
      const found: Segments = {}
      for (const key of ['intro', 'outro'] as const) {
        if (marked[key]) { continue }
        const match = await reader.detectSegment(id, reference, key === 'intro', duration)
        if (!active) { return }
        if (match) {
          found[key] = match
          setSegments(resolveSegments(chapters, duration, found))
        }
      }
    }
    void read().catch(() => undefined)
    return () => {
      active = false
      reader.cancelSegments()
    }
  }, [id, reference, duration])
  return segments
}
