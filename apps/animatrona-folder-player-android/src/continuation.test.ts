import { expect, test } from 'bun:test'
import { countdown, nextEpisode } from './continuation'
import { openHistory } from './history'
import { indexSeason } from './season'

const docs = Array.from({ length: 24 }, (_, n) => String(n + 1).padStart(2, '0')).reverse().flatMap(
  (id) => [
    id + '.mkv',
    'Audio/Studio/' + id + '.mka',
    ...(id === '11' ? [] : ['Subs/RU/' + id + '.signs.ass', id + '.full.srt']),
  ],
).map((relativePath) => ({ relativePath, id: relativePath }))
const season = indexSeason(docs)
test('24 серии, сортировка, конец и пропуск номеров', () => {
  expect(nextEpisode(season.episodes, '09.mkv')?.id).toBe('10.mkv')
  expect(nextEpisode(season.episodes, '24.mkv')).toBeUndefined()
  expect(nextEpisode(season.episodes, 'bonus.mkv')).toBeUndefined()
  expect(nextEpisode(season.episodes.filter((t) => t.id !== '10.mkv'), '09.mkv')).toBeUndefined()
})
test('Продолжение после перезапуска, отсутствующая дорожка, выключение и разные сериалы', () => {
  const history = openHistory('Movies')
  history.save('09.mkv', 57, 100, 100)
  history.save('10.mkv', 99, 100, 120)
  history.chooseSubtitle('09.mkv', 'Subs/RU/09.signs.ass', season.tracks, 'a')
  const h = openHistory('Movies', history.serialize(), 150)
  expect(h.latest(season.episodes, 150)?.id).toBe('09.mkv')
  expect(h.latest(season.episodes, 31 * 86400000)).toBeUndefined()
  expect(h.subtitle('10.mkv', season.tracks, 'a')).toBe('Subs/RU/10.signs.ass')
  expect(h.subtitle('11.mkv', season.tracks, 'a')).toBeUndefined()
  expect(h.subtitle('12.mkv', season.tracks, 'a')).toBe('Subs/RU/12.signs.ass')
  expect(h.subtitle('10.mkv', season.tracks, 'b')).toBeUndefined()
  h.chooseSubtitle('10.mkv', undefined, season.tracks, 'a')
  expect(openHistory('Movies', h.serialize()).subtitle('12.mkv', season.tracks, 'a')).toBeUndefined()
})
test('Отмена отзывает отложенный переход, повторный таймер не запускает дважды', () => {
  let tick = () => {}
  let calls = 0
  const cancel = countdown(
    () => {
      calls++
    },
    () => {},
    (fn) => {
      tick = fn
      return () => {}
    },
  )
  for (let i = 0; i < 9; i++) { tick() }
  cancel()
  tick()
  expect(calls).toBe(0)
  countdown(
    () => {
      calls++
    },
    () => {},
    (fn) => {
      tick = fn
      return () => {}
    },
  )
  for (let i = 0; i < 12; i++) { tick() }
  expect(calls).toBe(1)
})
