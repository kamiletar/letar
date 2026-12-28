import { expect, test } from 'bun:test'
import { gridColumns, gridFolders, gridVideos, searchGrid, videoCount } from './grid'
import { openHistory } from './history'
import { indexSeason } from './season'
const episodes =
  indexSeason(['S01E01', 'S01E02', 'S01E03', 'S01E04', 'S01E05'].map((id) => ({ id, relativePath: id + '.mkv' })))
    .episodes
const group = { path: 'Тест', index: { episodes, bonusVideos: [] } }
test('Колонки учитывают ширину и масштаб текста', () => {
  expect(gridColumns(393, 1)).toBe(2)
  expect(gridColumns(895, 1)).toBe(5)
  expect(gridColumns(320, 2)).toBe(1)
  expect(videoCount(12)).toBe('12 видео')
})
test('Сериал сгруппирован, одиночный файл не требует второго перехода', () => {
  const rows = gridFolders([group, { path: 'Фильм', index: { episodes: episodes.slice(0, 1), bonusVideos: [] } }])
  expect(rows[0].covers.length).toBe(4)
  expect(rows[0].video).toBeUndefined()
  expect(rows[1].video?.id).toBe('S01E01')
  expect(gridVideos([group])).toHaveLength(5)
})
test('Отложенные серии и прогресс изолированы по дереву', () => {
  const h = openHistory('one')
  h.save('a', 90, 120)
  h.toggleLater('a')
  const copy = openHistory('one', h.serialize())
  expect(copy.later('a')).toBe(true)
  expect(copy.progress('a')?.time).toBe(90)
  expect(openHistory('two', h.serialize()).later('a')).toBe(false)
  copy.toggleLater('a')
  expect(copy.later('a')).toBe(false)
})

test('Поиск в библиотеке находит серию за пределами четырёх кадров обложки', () => {
  const videos = gridVideos([group])
  expect(searchGrid(videos, ' e05 ').map((t) => t.key)).toEqual(['S01E05'])
  expect(searchGrid(videos, 'Серия 5').map((t) => t.key)).toEqual(['S01E05'])
  expect(searchGrid(videos, 'тест')).toHaveLength(5)
})
