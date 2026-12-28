import { expect, test } from 'bun:test'
import { localSource, playbackFailure, seekTarget } from './watch'
test('Один источник, внешний звук и возврат на встроенный', () => {
  expect(localSource('content://v')).toEqual({ videoSource: 'content://v' })
  expect(localSource('content://v', 'content://a')).toEqual({ videoSource: 'content://v', audioSource: 'content://a' })
  expect(() => localSource('content://v', 'https://invalid')).toThrow()
})
test('Перемотка учитывает границы видео', () => {
  expect(seekTarget(-1, 15)).toBe(0)
  expect(seekTarget(250, 15.1)).toBe(15.1)
  expect(seekTarget(11, 15)).toBe(11)
})
test('Доступ, формат и повреждение различимы', () => {
  expect(new Set(['2006', '4005', '3001'].map(playbackFailure)).size).toBe(3)
})
