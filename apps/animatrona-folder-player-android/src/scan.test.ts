import { expect, test } from 'bun:test'
import { studioSeason } from '../../../libs/folder-scan/src/fixtures/season'
import { createScanner, type Page, type ScanState } from './scan'
function page(files: string[], done = true, skipped = 0): Page {
  return { files: files.map((relativePath) => ({ relativePath, id: 'opaque:' + relativePath })), done, skipped }
}
test('собирает несколько порций, сохраняет варианты и удаляет исчезнувший документ', async () => {
  const rows = studioSeason.files
  const pages = [page(rows.slice(0, 4), false), page(rows.slice(4), true, 1), page([rows[0]]), page([])]
  const states: ScanState[] = []
  const scanner = createScanner(
    { nextPage: async () => pages.shift()!, cancelScan: () => {} },
    (state) => states.push(state),
  )
  await scanner.start()
  expect(states).toContainEqual({ status: 'reading', count: 4 })
  const result = states.at(-1)!
  if (result.status !== 'ready') { throw Error('Нет индекса') }
  expect(result.skipped).toBe(1)
  expect(result.index.episodes.map((e) => e.episodeType)).toEqual(['regular', 'regular', 'regular', 'ova'])
  expect(result.index.bonusVideos).toHaveLength(1)
  expect(result.index.tracks.some((t) => t.videoId.endsWith('SP01.mkv'))).toBe(false)
  expect(result.index.tracks.filter((t) => t.episodeNumber === 1).map((t) => t.id).sort()).toEqual(
    [
      studioSeason.episodes[0].studioA,
      studioSeason.episodes[0].studioB,
      studioSeason.episodes[0].full,
      studioSeason.episodes[0].signs,
    ].map((s) => 'opaque:' + s).sort(),
  )
  await scanner.start()
  expect(states.at(-1)).toMatchObject({ index: { tracks: [] } })
  await scanner.start()
  expect(states.at(-1)).toMatchObject({ index: { episodes: [] } })
})
test('смена дерева и отмена отбрасывают запоздавшие результаты', async () => {
  const states: ScanState[] = []
  const pending: Array<(p: Page) => void> = []
  const scanner = createScanner({
    nextPage: () => new Promise((resolve) => pending.push(resolve)),
    cancelScan: () => {},
  }, (s) => states.push(s))
  const first = scanner.start()
  const second = scanner.start()
  pending[1](page(['new.mkv']))
  await second
  pending[0](page(['old.mkv']))
  await first
  expect(states.at(-1)).toMatchObject({ index: { episodes: [{ relativePath: 'new.mkv' }] } })
  const third = scanner.start()
  scanner.cancel()
  pending[2](page(['late.mkv']))
  await third
  expect(states.at(-1)?.status).toBe('cancelled')
})
