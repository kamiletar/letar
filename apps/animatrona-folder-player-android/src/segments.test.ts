import { resolveSegments, skipActions } from '@letar/folder-scan/season'
import { expect, test } from 'bun:test'

const intro = { start: 54, end: 144 }
const outro = { start: 1335, end: 1425 }
const chapters = [{ ...intro, title: 'Opening' }, { ...outro, title: 'Credits' }, {
  start: 1425,
  end: 1425.152,
  title: 'Post Credits',
}]
test('Buchigire 01: не показываем пропуск в прологе, на границе и после перемотки', () => {
  const segments = resolveSegments(chapters, 1425.152)
  expect(skipActions(segments, 53, true)).toEqual([])
  expect(skipActions(segments, 54, true)).toEqual([{ label: 'Пропустить опенинг', target: 144 }])
  expect(skipActions(segments, 144, true)).toEqual([])
  expect(skipActions(segments, 1400, true)).toEqual([{ label: 'Следующая серия', target: 'next' }])
  expect(skipActions(segments, 1400, false)).toEqual([])
})
test('Buchigire 12: оставляем доступ к сцене и без следующей серии', () => {
  for (const duration of [1425, 1400.5]) {
    const segments = resolveSegments([{ title: 'ED', start: 1358, end: 1400 }], duration)
    const scene = { label: 'Пропустить эндинг', target: 1400 }
    expect(skipActions(segments, 1380, true)).toEqual([scene, { label: 'Следующая серия', target: 'next' }])
    expect(skipActions(segments, 1380, false)).toEqual([scene])
    expect(skipActions(segments, 1400, true)).toEqual([])
  }
})
test('Глава приоритетнее совпадения, поиск дополняет только пропуски', () => {
  expect(resolveSegments([{ ...intro, title: 'OP 1' }], 1425, { intro: { start: 0, end: 90 }, outro })).toEqual({
    intro,
    outro,
    after: false,
  })
  expect(resolveSegments([], 1425, { intro, outro })).toEqual({ intro, outro, after: false })
  expect(
    skipActions(
      resolveSegments([{ ...intro, title: 'Post Credits' }, { title: 'ED', start: 900, end: 0 }], 1425),
      100,
      true,
    ),
  ).toEqual([])
  expect(skipActions(resolveSegments([], 1425), 1400, true)).toEqual([])
})

test('MKV с метками начала без ChapterTimeEnd', () => {
  expect(
    resolveSegments([
      { start: 29, title: 'Opening' },
      { start: 119, title: 'Main' },
      { start: 1335, title: 'Credits' },
      { start: 1425, title: 'Post Credits' },
    ], 1425.066),
  ).toEqual({ intro: { start: 29, end: 119 }, outro, after: false })
})

test('Округление времени до миллисекунд после seek на паузе не возвращает кнопку', () => {
  const found = resolveSegments([], 1425, { intro: { start: 54.1, end: 144.34133 } })
  expect(skipActions(found, 144.341, true)).toEqual([])
})
test('Один последний OP без конца не должен вести в конец видео', () => {
  expect(skipActions(resolveSegments([{ start: 1200, title: 'OP' }], 1425), 1230, true)).toEqual([])
})
