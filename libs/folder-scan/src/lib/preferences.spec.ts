import { expect, it } from 'vitest'
import { nestedSeason, studioSeason } from '../fixtures/season'
import { indexSeason, type PreferenceStore, type Track, trackPreferences } from './season'

function setup(files = studioSeason.files.filter((f) => !f.includes('копия'))) {
  const { tracks } = indexSeason(files.map((relativePath) => ({ id: relativePath, relativePath })))
  const values = new Map()
  const store: PreferenceStore = {
    read: (key) => values.get(key),
    write: (key, value) => {
      values.set(key, value)
    },
  }
  const player = trackPreferences(store, 'folder')
  return { tracks, player, store }
}
const [one, two, three] = studioSeason.episodes
it('переносит Studio B и надписи, пропуск не изменяет предпочтение', () => {
  const { player, tracks, store } = setup()
  const pair = (video: string) => player.resolve(video, tracks)
  expect(pair(one.video).subtitle.status).toBe('unset')
  player.choose('audio', tracks.find((t) => t.id === one.studioB)!)
  player.choose('subtitle', tracks.find((t) => t.id === one.signs)!)
  expect(pair(two.video)).toMatchObject({ audio: { status: 'missing' }, subtitle: { track: { id: two.signs } } })
  player.choose('audio', tracks.find((t) => t.id === two.studioA)!, two.video)
  expect(pair(two.video).audio).toMatchObject({ track: { id: two.studioA } })
  expect(trackPreferences(store, 'folder').resolve(three.video, tracks).audio).toMatchObject({
    track: { id: 'Audio/Studio B/03.mka' },
  })
  expect(trackPreferences(store, 'another').resolve(one.video, tracks).audio.status).toBe('unset')
})
it('выключает субтитры, исправление для серии ограничено её идентификатором', () => {
  const { player, tracks } = setup()
  player.choose('subtitle', 'off')
  player.choose('subtitle', tracks.find((t) => t.id === one.full)!, one.video)
  const other = tracks.map((t) => ({ ...t, videoId: 'S02E01' }))
  expect(player.resolve('S02E01', other).subtitle.status).toBe('off')
  expect(player.resolve(one.video, tracks).subtitle).toMatchObject({ track: { id: one.full } })
  expect(player.resolve(one.video, []).subtitle.status).toBe('missing')
  player.choose('subtitle', null, one.video)
  expect(player.resolve(one.video, tracks).subtitle.status).toBe('off')
})
it('учитывает язык и роль, требует решения при дублях, позволяет уточнить один файл', () => {
  const { player, tracks } = setup(nestedSeason().files)
  const sub = tracks.find((t) => t.kind === 'subtitle')!
  const variants: Track[] = [{ ...sub, id: 'en', language: 'en' }, { ...sub, id: 'full', subtitleType: 'full' }]
  player.choose('subtitle', sub)
  const pick = () => player.resolve(sub.videoId, variants).subtitle
  expect(pick().status).toBe('missing')
  variants.push(sub)
  expect(pick()).toMatchObject({ track: sub })
  variants.push({ ...sub, id: 'copy' })
  expect(pick().status).toBe('ambiguous')
  player.choose('subtitle', sub, sub.videoId)
  expect(pick()).toMatchObject({ track: sub })
  expect(() => player.choose('audio', sub)).toThrow()
  expect(() => player.choose('subtitle', sub, 'other')).toThrow()
})
