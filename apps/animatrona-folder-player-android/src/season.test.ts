import { expect, test } from 'bun:test'
import { indexSeason } from './season'
test('сохраняет непрозрачные идентификаторы документов SAF', () => {
  const result = indexSeason(
    ['S01E02.mkv', 'S01E02.IVI.mka', 'S01E02.signs.ass'].map((relativePath, i) => ({
      relativePath,
      id: 'content://storage/99' + i,
    })),
  )
  expect(result.tracks.map((t) => [t.id, t.videoId])).toEqual([['content://storage/991', 'content://storage/990'], [
    'content://storage/992',
    'content://storage/990',
  ]])
})
