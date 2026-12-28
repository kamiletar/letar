import path from 'path'
import { describeEpisode, type MediaDocument } from './episodes'
import { scanDirectoryRecursive } from './fs-utils'
import { matchTracks } from './matcher'

/** Адаптер файловой системы. В ядро уходят только относительные имена и ключи. */
export async function scanTrackFiles(
  root: string,
  videos: Array<{ path: string; episodeNumber: number }>,
  extensions: ReadonlySet<string>,
) {
  const documents: MediaDocument[] = []
  const dirs = new Set<string>()
  for await (const id of scanDirectoryRecursive(root, extensions, 5)) {
    const relativePath = path.relative(root, id)
    documents.push({ id, relativePath })
    if (path.dirname(relativePath) !== '.') { dirs.add(path.dirname(id)) }
  }
  const refs = videos.map((v) => {
    const relativePath = path.isAbsolute(v.path) ? path.relative(root, v.path) : v.path
    return { ...describeEpisode(relativePath), relativePath, id: v.path, episodeNumber: v.episodeNumber }
  })
  const { tracks, issues } = matchTracks(refs, documents)
  return { tracks, issues, dirs: [...dirs], unmatchedFiles: issues.flatMap((i) => i.trackIds) }
}
