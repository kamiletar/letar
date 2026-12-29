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
test('Обновление сохраняет карточки до последней страницы и не дублирует обход', async () => {
  const states: ScanState[] = []
  const pending: Array<(p: Page) => void> = []
  const scanner = createScanner({
    nextPage: () => new Promise((resolve) => pending.push(resolve)),
    cancelScan: () => {},
  }, (state) => states.push(state))
  const first = scanner.start()
  pending[0](page(['01.mkv']))
  await first
  const before = states.at(-1)!
  if (before.status !== 'ready') { throw Error('Нет индекса') }
  states.length = 0
  const refresh = scanner.refresh(before)
  void scanner.refresh(before)
  expect(pending).toHaveLength(2)
  pending[1](page(['02.mkv'], false))
  await Promise.resolve()
  expect(states).toEqual([{ ...before, refreshing: true }])
  pending[2](page(['03.mkv']))
  await refresh
  expect(states.at(-1)).toMatchObject({
    status: 'ready',
    index: {
      episodes: [
        { relativePath: '02.mkv' },
        { relativePath: '03.mkv' },
      ],
    },
  })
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

async function movies(paths: string[]) {
  let current: ScanState | undefined
  const scanner = createScanner({ nextPage: async () => page(paths), cancelScan: () => {} }, (s) => {
    current = s
  })
  await scanner.start()
  if (current?.status !== 'ready') { throw Error('Сканирование не завершилось') }
  return current.collections
}
test('Movies разделяет совпадающие имена, озвучку и вложенные надписи', async () => {
  const paths = ['Anime/A', 'Anime/B'].flatMap((dir) =>
    ['01.mkv', 'RUS Sound [IVI]/01.IVI.mka', 'RUS Sound [IVI]/надписи/01.signs.ass'].map((name) => dir + '/' + name)
  )
  const list = await movies([...paths, 'Anime/B/02.mkv', 'Anime/A/Audio/02.mka'])
  expect(list.map((s) => s.path)).toEqual(['Anime/A', 'Anime/B'])
  for (const series of list) {
    expect(series.index.tracks).toHaveLength(2)
    expect(
      series.index.tracks.every((t) =>
        t.id.startsWith('opaque:' + series.path + '/') && t.videoId === 'opaque:' + series.path + '/01.mkv'
      ),
    ).toBe(true)
  }
})
test('Один сезон сохраняет бонусы и отдельное дерево звука', async () => {
  const list = await movies(['Video/01.mkv', 'Audio/01.mka', 'Extras/OP.mkv'])
  expect(list).toHaveLength(1)
  expect(list[0].index.tracks).toHaveLength(1)
  expect(list[0].index.bonusVideos).toHaveLength(1)
})
test('Фильмы в корне и вложенные сезоны не смешиваются', async () => {
  const list = await movies(['Film.mkv', 'A/S01/01.mkv', 'A/S02/01.mkv', 'B/01.mkv', 'B/Audio/01.mka'])
  expect(list.map((s) => s.path)).toEqual(['', 'A/S01', 'A/S02', 'B'])
  expect(list.find((s) => s.path === 'B')?.index.tracks).toHaveLength(1)
})

test('Посторонний ASS рядом с категорией не объединяет два сериала', async () => {
  const list = await movies(['Anime/A/01.mkv', 'Anime/B/01.mkv', '01.ass'])
  expect(list.map((s) => s.path)).toEqual(['Anime/A', 'Anime/B'])
  expect(list.every((s) => !s.index.tracks.length)).toBe(true)
})

test('привязывает Fonts только к ASS своего сезона, включая соседнюю папку Video', async () => {
  const calls: unknown[] = []
  const port = {
    nextPage: async () =>
      page([
        'A/Video/01.mkv',
        'A/Video/01.ass',
        'A/Fonts/demo/Foo.TTF',
        'A/Fonts/Readme.txt',
        'A/Other/Fake.ttf',
        'B/01.mkv',
        'B/01.ssa',
        'B/01.srt',
        'B/Шрифты/Base.otf',
        'Fonts/shared.ttf',
      ]),
    cancelScan: () => {},
    setSeasonFonts: async (_token: number, groups: unknown) => {
      calls.push(groups)
    },
  }
  await createScanner(port, () => {}).start()
  expect(calls).toEqual([[
    { tracks: ['opaque:A/Video/01.ass'], fonts: ['opaque:A/Fonts/demo/Foo.TTF'] },
    { tracks: ['opaque:B/01.ssa'], fonts: ['opaque:B/Шрифты/Base.otf'] },
  ]])
})
