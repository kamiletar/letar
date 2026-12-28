import { expect, it } from 'vitest'
import { listEpisodes, parseEpisodeInfo, parseEpisodeNumber } from './episodes'

it('отличает год, разрешение и бонусы от номера серии', () => {
  for (const name of ['[2025] Show [1080p].mkv', 'Show 1920x1080.mkv', 'Show 2025.mkv', '[1080].mkv']) {
    expect(parseEpisodeNumber(name)).toBeNull()
  }
  for (const name of ['OVA02', 'SP02']) { expect(parseEpisodeInfo(name + '.mkv')).toEqual({ type: 'ova', number: 2 }) }
  const names = ['S02E02', 'S01E10', 'S01E02', 'NCOP01', 'ED02', 'SP01']
  const result = listEpisodes(names.map((name, i) => ({ id: String(i), relativePath: name + '.mkv' })))
  expect(result.episodes.map((e) => e.id)).toEqual(['2', '1', '0', '5'])
  expect(result.bonusVideos.map((e) => e.id)).toEqual(['4', '3'])
})
