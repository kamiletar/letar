import { expect, test } from 'bun:test'
import { indexSeason } from './season'
import { subtitleOptions } from './subtitles'
test('Внешние ASS, SSA, SRT и WebVTT сохраняют тип и не зависят от расширения content URI', () => {
  const files = [
    '01.mkv',
    'RUS Sound [IVI]/надписи/01.signs.ass',
    'Subs/01.full.SSA',
    'Subs/01.srt',
    '02.mkv',
    '02.ass',
    '02.en.VTT',
  ].map((relativePath, i) => ({ id: 'content://' + i, relativePath }))
  const options = subtitleOptions(files, indexSeason(files).tracks).get(files[0].id)!
  expect(options.map((t) => t.id)).toEqual(['content://1', 'content://2', 'content://3'])
  expect(options.map((t) => t.format)).toEqual(['ass', 'ass', 'srt'])
  const second = subtitleOptions(files, indexSeason(files).tracks).get('content://4')
  expect(second?.map((t) => t.format)).toEqual(['ass', 'vtt'])
  expect(options[0].label).toContain('Надписи')
  expect(options[0].label).toContain('IVI')
  expect(options[1].label).toContain('Полные')
})
