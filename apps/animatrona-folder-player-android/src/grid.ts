import type { ScanState } from './scan'

type Index = Extract<ScanState, { status: 'ready' }>['index']
type Folder = { path: string; index: Pick<Index, 'episodes' | 'bonusVideos'> }
type Video = Index['episodes'][number]
export type Tile = { key: string; path: string; title: string; covers: Video[]; count: number; video?: Video }

export function gridColumns(width: number, scale: number, { left, right } = { left: 0, right: 0 }) {
  return Math.max(1, Math.min(8, Math.floor((width - left - right) / (170 * Math.max(1, scale)))))
}
export function videoCount(count: number) {
  return count + ' видео'
}

function videoTile(path: string, video: Video): Tile {
  const title = video.relativePath.split('/').pop()!.replace(/\.[^.]+$/, '').replace(/[._]+/g, ' ')
  return { key: video.id, path, title, covers: [video], video, count: 1 }
}
export function gridVideos(groups: Folder[]) {
  return groups.flatMap(({ path, index }) =>
    [...index.episodes, ...index.bonusVideos].map((video) => videoTile(path, video))
  )
}
export function gridFolders(groups: Folder[]): Tile[] {
  return groups.flatMap(({ path, index }): Tile[] => {
    const videos = [...index.episodes, ...index.bonusVideos]
    if (!path || videos.length === 1) { return videos.map((video) => videoTile(path, video)) }
    return [{
      key: 'folder:' + path,
      path,
      title: path.replace(/[._]+/g, ' '),
      count: videos.length,
      covers: videos.slice(0, 4),
    }]
  })
}

export function searchGrid(items: Tile[], query?: string) {
  const term = query?.trim().toLowerCase()
  if (!term) { return items.slice() }
  const episode = term.match(/^серия\s+(\d+)$/)
  return items.filter((t) =>
    episode
      ? t.video?.episodeNumber === Number(episode[1])
      : [t.title, t.path, t.video?.relativePath].some((value) => value?.toLowerCase().includes(term))
  )
}
