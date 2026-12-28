import { expect, it } from 'vitest'
import { assBoundary, compareTiming, referenceFrame } from './timing'
it('отличает шаг 250 мс, сдвиг на один кадр и остановку', () => {
  const frames = Array.from({ length: 72 }, (_, i) => Math.round(i * 1001 / 24))
  const expected = frames.map(referenceFrame)
  expect(compareTiming(frames, expected)).toEqual({ maxPx: 0, misses: 0 })
  expect(compareTiming(frames, frames.map((_, i) => expected[Math.max(0, i - 1)])).maxPx).toBeGreaterThan(7)
  const stepped = compareTiming(frames, frames.map((t) => referenceFrame(Math.floor(t / 250) * 250)))
  expect(stepped.maxPx).toBeGreaterThan(40)
  expect(stepped.misses).toBe(2)
  expect(referenceFrame(2500).x).toBe(referenceFrame(2000).x)
})
it('округляет границу ASS так, чтобы предыдущий кадр остался видимым', () => {
  expect(assBoundary(167)).toBe('0:00:00.16')
  expect(assBoundary(1001)).toBe('0:00:01.00')
})
