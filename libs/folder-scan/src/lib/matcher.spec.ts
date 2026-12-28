import { expect, it } from 'vitest'
import { nestedSeason, studioSeason } from '../fixtures/season'
import { indexSeason } from './season'
const scan = (files: string[]) =>
  indexSeason(files.map((relativePath) => ({ relativePath, id: relativePath.replaceAll('\\', '/') })))
it('IVI, оба разделителя, пропуск без сдвига', () => {
  for (const omit of [true, false]) {
    const { files, episodes } = nestedSeason(omit)
    const tracks = scan(files).tracks
    expect(scan(files.map((f) => f.replaceAll('/', '\\'))).tracks).toEqual(tracks)
    expect(tracks).toHaveLength(omit ? 23 : 24)
    for (const e of episodes) {
      expect(tracks).toContainEqual(
        expect.objectContaining({ id: e.audio, videoId: e.video, groupName: 'IVI', language: 'ru' }),
      )
      if (e.signs) {
        expect(tracks).toContainEqual(
          expect.objectContaining({
            id: e.signs,
            videoId: e.video,
            subtitleType: 'signs',
            groupName: 'IVI',
            language: 'ru',
          }),
        )
      }
    }
  }
})
it('различает студии, дубли, бонусы, полные субтитры и надписи', () => {
  const { tracks, issues } = scan(studioSeason.files)
  expect(tracks).toHaveLength(10)
  expect(issues.map((i) => i.reason).sort()).toEqual(['duplicate', 'unmatched'])
  for (const e of studioSeason.episodes) {
    for (const id of [e.studioA, e.full, e.signs]) { expect(tracks.find((t) => t.id === id)?.videoId).toBe(e.video) }
  }
})
it('не путает префиксы, сезоны и дубли видео', () => {
  const files = ['1.mkv', '10.mkv', '10.mka', '11.ass', '1.ru_Team.ass']
  expect(scan(files).tracks.map((t) => t.videoId)).toEqual(['10.mkv', '1.mkv'])
  expect(scan(['S01E01.mkv', 'S02E01.mkv', '01.mka']).issues[0]?.candidates).toHaveLength(2)
  expect(scan(['Season 1/01.mkv', 'Season 2/01.mkv', 'Season 2/01.mka']).tracks[0]?.videoId).toBe('Season 2/01.mkv')
  expect(scan(['a/01.mkv', 'b/01.mkv', '01.ass']).tracks).toHaveLength(0)
  expect(scan(['01.mkv', 'SP01.ass', '02.ass', 'OP01.mka']).tracks).toHaveLength(0)
})

it('сохраняет дорожку рядом с видео, если в соседней папке есть одноимённая серия', () => {
  const { tracks } = scan(['A/01.mkv', 'B/01.mkv', 'B/01.signs.ass', 'A/01.mka'])
  expect(tracks.map((t) => t.videoId)).toEqual(['B/01.mkv', 'A/01.mkv'])
})
it('технические метки не попадают в группу, а явный номер не теряется', () => {
  const { tracks } = scan(['S01E1080.mkv', 'S01E1080.[1080p AVC AAC].mka'])
  expect(tracks[0]?.episodeNumber).toBe(1080)
  expect(tracks[0]?.groupName).toBeUndefined()
})
