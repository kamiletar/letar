import { expect, test } from 'bun:test'
import { localSource, playbackFailure, recoveryTracks, sameSource, seekTarget, voiceLabels } from './watch'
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

test('У видео без встроенного звука возвращаем последнюю рабочую озвучку', async () => {
  const { audioFallback } = await import('./watch')
  expect(audioFallback(0, 'external', ['external', 'b'])).toBe('external')
  expect(audioFallback(1, 'external', ['external'])).toBeUndefined()
  expect(audioFallback(0, 'removed', ['a', 'b'])).toBeUndefined()
  expect(audioFallback(0, undefined, ['a'])).toBe('a')
})

test('Нераспознанный файл можно привязать вручную только из текущего каталога', async () => {
  const { manualVoices } = await import('./watch')
  const file = { id: 'a', relativePath: 'Audio/No number.mka' }
  const result = manualVoices([file], [{ candidates: [], trackIds: ['a', 'other'] }])
  expect(result.get('v')).toEqual([file])
})

test('Панель дорожек сохраняет воспроизведение и не снимает паузу', async () => {
  const { openPlayerMenu } = await import('./watch')
  for (const paused of [true, false]) {
    expect(openPlayerMenu('tracks', paused)).toEqual({ menu: 'tracks', paused })
    expect(openPlayerMenu('episode', paused).paused).toBe(true)
  }
})

test('После ошибки предлагаем только другой источник звука', () => {
  const sources = ['embedded:1', 'studio', 'reset'].map((id) => ({ id }))
  expect(recoveryTracks(sources, 'studio').map((t) => t.id)).toEqual(['embedded:1'])
  expect(recoveryTracks(sources, undefined).map((t) => t.id)).toEqual(['studio'])
  expect(recoveryTracks([{ id: 'embedded' }], undefined)).toEqual([])
})
