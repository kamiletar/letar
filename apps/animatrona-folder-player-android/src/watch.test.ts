import { expect, test } from 'bun:test'
import { localSource, playbackFailure, sameSource, seekTarget, voiceLabels } from './watch'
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

test('Устаревший ответ не меняет текущий звук или серию', () => {
  const source = { videoSource: 'v', audioSource: 'a' }
  expect(sameSource(source, 'v', 'a')).toBe(true)
  expect(sameSource(source, 'v', 'b')).toBe(false)
  expect(sameSource(source, 'w', 'a')).toBe(false)
  expect(sameSource(source, 'v')).toBe(false)
  expect(sameSource({ videoSource: 'v', audioSource: null }, 'v')).toBe(true)
})
test('Одинаковые названия озвучек получают различимые номера', () => {
  expect(voiceLabels(['IVI', 'IVI', 'Дубляж'])).toEqual(['IVI · 1', 'IVI · 2', 'Дубляж'])
})

test('При неоднозначности доступны только подходящие внешние аудиофайлы', async () => {
  const { manualVoices } = await import('./watch')
  const files = [{ id: 'a', relativePath: 'A/01.mka' }, { id: 'b', relativePath: 'B/01.mka' }, {
    id: 's',
    relativePath: 'A/01.ass',
  }]
  const options = manualVoices(files, [{ candidates: ['1', '2'], trackIds: ['a', 's'] }, {
    candidates: ['2'],
    trackIds: ['b'],
  }])
  expect(options.get('1')).toEqual([files[0]])
  expect(options.get('2')).toEqual([files[0], files[1]])
})
