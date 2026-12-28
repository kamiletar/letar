import { isBonusVideo, type MediaDocument } from './episodes'
import { AUDIO_EXTENSIONS, hasExtension, PLAYABLE_VIDEO_EXTENSIONS, SUBTITLE_EXTENSIONS } from './media-extensions'
import { isSeasonFont } from './season-fonts'

/** Отделяем соседние каталоги с видео до поиска звука по номеру серии. */
export function splitCollections(files: readonly MediaDocument[]) {
  const result: { path: string; files: MediaDocument[] }[] = []
  function split(items: MediaDocument[], base: string) {
    const branches = new Set<string>()
    const child = (file: MediaDocument) => file.relativePath.includes('/') ? file.relativePath.split('/')[0] : ''
    for (const file of items) {
      if (hasExtension(file.relativePath, PLAYABLE_VIDEO_EXTENSIONS) && !isBonusVideo(file.relativePath)) {
        branches.add(child(file))
      }
    }
    if (!branches.size || branches.size === 1 && branches.has('')) {
      result.push({ path: base, files: items })
      return
    }
    const groups = new Map<string, MediaDocument[]>()
    const local: MediaDocument[] = []
    for (const file of items) {
      const dir = child(file)
      if (!dir || !branches.has(dir)) {
        local.push(file)
        continue
      }
      const group = groups.get(dir) ?? []
      group.push({ ...file, relativePath: file.relativePath.slice(dir.length + 1) })
      groups.set(dir, group)
    }
    const start = result.length
    if (branches.has('')) { result.push({ path: base, files: local }) }
    for (const [dir, group] of groups) { split(group, base ? base + '/' + dir : dir) }
    // Общая папка Audio рядом с Video относится к одному сезону, но не ко всей библиотеке.
    if (!branches.has('') && local.length) {
      const bonus = local.filter((f) => hasExtension(f.relativePath, PLAYABLE_VIDEO_EXTENSIONS))
      const tracks = local.some((f) =>
        hasExtension(f.relativePath, AUDIO_EXTENSIONS) || hasExtension(f.relativePath, SUBTITLE_EXTENSIONS)
      )
      if (result.length === start + 1 && (bonus.length || tracks)) { result[start] = { path: base, files: items } }
      else if (result.length === start + 1) { result[start].files.push(...local.filter(isSeasonFont)) }
      else if (bonus.length) { result.push({ path: base, files: local }) }
    }
  }
  split(files.map((f) => ({ ...f, relativePath: f.relativePath.replaceAll('\\', '/') })), '')
  return result.sort((a, b) => a.path.localeCompare(b.path))
}
