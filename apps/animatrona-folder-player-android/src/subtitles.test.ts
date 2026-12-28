import { expect, test } from 'bun:test'
import { indexSeason } from './season'
import { subtitleOptions } from './subtitles'
test('Внешние ASS и SSA сохраняют тип и не зависят от расширения content URI', () => {
  const files = [
    '01.mkv',
    'RUS Sound [IVI]/надписи/01.signs.ass',
    'Subs/01.full.SSA',
    'Subs/01.srt',
    '02.mkv',
    '02.ass',
  ].map((relativePath, i) => ({ id: 'content://' + i, relativePath }))
  const options = subtitleOptions(files, indexSeason(files).tracks).get(files[0].id)!
  expect(options.map((t) => t.id)).toEqual(['content://1', 'content://2'])
  expect(options[0].label).toContain('Надписи')
  expect(options[0].label).toContain('IVI')
  expect(options[1].label).toContain('Полные')
})
