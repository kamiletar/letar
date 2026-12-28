import { createPlayerTaps } from '@letar/exoplayer-sync/src/tap'
import { expect, test } from 'bun:test'

function fixture() {
  const events: (number | string)[] = []
  const taps = createPlayerTaps()
  const tap = (x: number, now: number, currentTime = 50) =>
    taps.release(x, 300, now, {
      currentTime,
      duration: 100,
      onSeek: (t) => events.push(t),
      onTogglePlay: () => events.push('play'),
      onToggleControls: () => events.push('controls'),
      feedback: (d) => events.push(String(d)),
      hide: () => {},
    })
  return { events, taps, tap }
}
test('Два, три и четыре тапа от одной позиции, даже если прогресс запаздывает', () => {
  const { tap, taps, events } = fixture()
  tap(280, 0)
  tap(260, 200)
  tap(290, 350, 60)
  tap(220, 500, 60)
  expect(events).toEqual([60, '10', 70, '20', 80, '30'])
  tap(40, 600, 80)
  tap(60, 700, 80)
  expect(events.slice(-2)).toEqual([70, '-10'])
  taps.reset()
})
test('Центр, таймаут, края и сброс при блокировке', () => {
  const { tap, taps, events } = fixture()
  tap(150, 0)
  tap(150, 100)
  tap(10, 200)
  tap(10, 600)
  tap(20, 720, 5)
  tap(260, 900)
  tap(260, 1100, 95)
  taps.reset()
  tap(260, 1250)
  expect(events).toEqual(['play', 0, '-5', 100, '5'])
  taps.reset()
})
test('Один тап переключает панели, сброс отменяет отложенное действие', async () => {
  const { tap, taps, events } = fixture()
  tap(150, 0)
  taps.reset()
  tap(30, 200)
  await Bun.sleep(350)
  expect(events).toEqual(['controls'])
})
