import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { scanForExternalAudio } from '../lib/external-audio-scanner'
import { scanForExternalSubtitles } from '../lib/external-subtitle-scanner'
import { nestedSeason, studioSeason } from './season'

it('различает пропуск, конфликт и однозначную пару', () => {
  expect(studioSeason.episodes.map((e) => e.studioB)).toEqual(['Audio/Studio B/01.mka', null, 'ambiguous'])
  expect(studioSeason.files).toContain('Audio/Studio A/S02E01.mka')
})
for (const omit of [false, true]) {
  it('надписи внутри озвучки, пропуск 06 = ' + omit, async () => {
    const root = mkdtempSync(join(tmpdir(), 'season-'))
    try {
      const { files, episodes } = nestedSeason(omit)
      for (const name of files) {
        const path = join(root, name)
        mkdirSync(dirname(path), { recursive: true })
        writeFileSync(path, '')
      }
      const videos = episodes.map((e) => ({ path: join(root, e.video), episodeNumber: e.number }))
      const { audioTracks } = await scanForExternalAudio(root, videos)
      const { subtitles } = await scanForExternalSubtitles(root, videos)
      expect(audioTracks).toHaveLength(12)
      expect(subtitles).toHaveLength(omit ? 11 : 12)
      for (const e of episodes) {
        expect(audioTracks.filter((t) => t.episodeNumber === e.number)).toEqual([
          expect.objectContaining({ filePath: join(root, e.audio), groupName: e.group }),
        ])
        expect(subtitles.filter((t) => t.episodeNumber === e.number)).toEqual(
          e.signs
            ? [
              expect.objectContaining({
                filePath: join(root, e.signs),
                subtitleType: 'signs',
                groupName: e.group,
                language: 'ru',
              }),
            ]
            : [],
        )
      }
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}
