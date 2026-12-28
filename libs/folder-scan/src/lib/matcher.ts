import { describeEpisode, listEpisodes, type MediaDocument } from './episodes'
import { AUDIO_EXTENSIONS, hasExtension, PLAYABLE_VIDEO_EXTENSIONS, SUBTITLE_EXTENSIONS } from './media-extensions'
import { detectSubtitleType, type SubtitleType } from './subtitle-type'

type Video = MediaDocument & ReturnType<typeof describeEpisode>
export interface Track {
  id: string
  videoId: string
  episodeNumber: number | null
  kind: 'audio' | 'subtitle'
  groupName?: string
  language: string
  suffix?: { lang: string; group: string }
  subtitleType?: SubtitleType
}
export interface TrackIssue {
  reason: 'duplicate' | 'ambiguous' | 'unmatched'
  trackIds: string[]
  candidates: string[]
}

const stem = (name: string) => name.split(/[/\\]/).pop()!.replace(/\.[^.]+$/, '')
const technical =
  /^\[?(?:\d{3,4}(?:p|x\d+)?|web[- ]?dl|bdrip|bdremux|avc|aac|hevc|x26[45]|flac|opus|dts|ac3|av1)(?:\b|$)/i

export function bracketGroup(dir: string) {
  return dir.match(/\[([^\]]+)\]/g)?.map((s) => s.slice(1, -1).trim()).find((s) => s && !technical.test(s))
}

function metadata(file: MediaDocument, video: Video): Track {
  const name = stem(file.relativePath)
  const dirs = file.relativePath.split(/[/\\]/).slice(0, -1).reverse()
  const audio = hasExtension(file.relativePath, AUDIO_EXTENSIONS)
  const pair = name.match(/\.([a-z]{2,3})_([^.]+)$/i)
  const suffix = pair ? { lang: pair[1].toLowerCase(), group: pair[2].toLowerCase() } : undefined
  const tag = name.split('.').slice(1).reverse().find((s) => /^(?:ru|rus|en|eng|ja|jp|jpn)$/i.test(s))
  const language = suffix || tag
    ? normalizeLanguageCode(suffix?.lang ?? tag!)
    : dirs.map(detectLanguageFromFolder).find((l) => l !== 'und') ?? 'und'
  const folder = dirs.find((d) =>
    !/^(?:subs?|subtitles|субтитры|надписи|signs|full|копия|copy|season[ _.-]*\d+|s\d+)$/i.test(d)
  )
  const label = name.toLowerCase().startsWith(stem(video.relativePath).toLowerCase() + '.')
    ? name.split('.').at(-1)
    : undefined
  const studio =
    label && !technical.test(label) && !/^(?:signs|songs|full|forced|ru|rus|en|eng|jp|jpn|ja)$/i.test(label)
      ? label
      : undefined
  const groupName = suffix?.group
    ?? (folder ? bracketGroup(folder) ?? (technical.test(folder.replace(/^\[/, '')) ? undefined : folder) : undefined)
    ?? studio
  return {
    id: file.id,
    videoId: video.id,
    episodeNumber: video.episodeNumber,
    kind: audio ? 'audio' : 'subtitle',
    groupName,
    language,
    suffix,
    subtitleType: audio ? undefined : detectSubtitleType({ filePath: file.relativePath }),
  }
}

function append<T>(map: Map<string, T[]>, key: string, item: T) {
  const bucket = map.get(key)
  if (bucket) { bucket.push(item) }
  else { map.set(key, [item]) }
}

/** Точное имя имеет приоритет. Номер сам по себе не разрешает конфликт сезонов. */
function videoLookup(videos: readonly Video[]) {
  const names = new Map<string, Video[]>()
  const numbers = new Map<string, Video[]>()
  for (const video of videos) {
    append(names, stem(video.relativePath).toLowerCase(), video)
    if (video.episodeNumber !== null) { append(numbers, String(video.episodeNumber), video) }
  }
  return (file: MediaDocument) => {
    const info = describeEpisode(file.relativePath)
    const compatible = (v: Video) =>
      v.isBonus === info.isBonus && v.episodeType === info.episodeType
      && (info.season === null || v.season === info.season)
    const choose = (matches: Video[]) => {
      const valid = matches.filter(compatible)
      if (valid.length < 2) { return valid }
      const folder = (path: string) => path.split(/[/\\]/).slice(0, -1).join('/')
      const parent = folder(file.relativePath)
      const local = valid.filter((v) => folder(v.relativePath) === parent)
      return local.length ? local : valid
    }
    let key = stem(file.relativePath).toLowerCase()
    while (key) {
      const exact = names.get(key)
      if (exact) { return choose(exact) }
      const dot = key.lastIndexOf('.')
      if (dot < 0) { break }
      key = key.slice(0, dot)
    }
    if (info.isBonus) { return [] }
    if (info.episodeNumber !== null) { return choose(numbers.get(String(info.episodeNumber)) ?? []) }
    // Произвольные имена субтитров допустимы только для одиночного фильма.
    return videos.length === 1 && describeEpisode(videos[0].relativePath).episodeNumber === null
        && compatible(videos[0]) && hasExtension(file.relativePath, SUBTITLE_EXTENSIONS)
      ? [videos[0]]
      : []
  }
}

export function matchTracks(videos: readonly Video[], documents: readonly MediaDocument[]) {
  const lookup = videoLookup(videos)
  const issues: TrackIssue[] = []
  const groups = new Map<string, Track[]>()
  for (const file of documents) {
    const candidates = lookup(file)
    if (candidates.length !== 1) {
      issues.push({
        reason: candidates.length ? 'ambiguous' : 'unmatched',
        trackIds: [file.id],
        candidates: candidates.map((v) => v.id),
      })
      continue
    }
    const track = metadata(file, candidates[0])
    const key = JSON.stringify([
      track.videoId,
      track.kind,
      track.groupName?.toLowerCase(),
      track.language,
      track.subtitleType,
      stem(file.relativePath).toLowerCase(),
    ])
    append(groups, key, track)
  }
  const tracks: Track[] = []
  for (const group of groups.values()) {
    if (group.length === 1) { tracks.push(group[0]) }
    else { issues.push({ reason: 'duplicate', trackIds: group.map((t) => t.id), candidates: [group[0].videoId] }) }
  }
  return { tracks, issues }
}

export function indexSeason(files: readonly MediaDocument[]) {
  const { episodes, bonusVideos } = listEpisodes(
    files.filter((f) => hasExtension(f.relativePath, PLAYABLE_VIDEO_EXTENSIONS)),
  )
  const documents = files.filter((f) =>
    hasExtension(f.relativePath, AUDIO_EXTENSIONS) || hasExtension(f.relativePath, SUBTITLE_EXTENSIONS)
  )
  return { episodes, bonusVideos, ...matchTracks([...episodes, ...bonusVideos], documents) }
}

/** Совместимость с прямыми вызовами сканеров. */
export function fuzzyMatchToVideo(relativePath: string, videoFiles: Array<{ path: string; episodeNumber: number }>) {
  const videos = videoFiles.map((v) => ({
    ...describeEpisode(v.path),
    id: v.path,
    relativePath: v.path,
    episodeNumber: v.episodeNumber,
  }))
  const track = matchTracks(videos, [{ id: relativePath, relativePath }]).tracks[0]
  if (!track || track.episodeNumber === null) { return null }
  return { episodeNumber: track.episodeNumber, ...(track.suffix ? { suffix: track.suffix } : {}) }
}

export function normalizeLanguageCode(code: string): string {
  const lower = code.toLowerCase()

  // Русский
  if (lower === 'ru' || lower === 'rus') {
    return 'ru'
  }
  // Английский
  if (lower === 'en' || lower === 'eng') {
    return 'en'
  }
  // Японский
  if (lower === 'ja' || lower === 'jp' || lower === 'jpn') {
    return 'ja'
  }

  return lower.slice(0, 2) // Вернуть первые 2 символа как есть
}

/**
 * Определить язык по названию папки
 */
export function detectLanguageFromFolder(folderName: string): string {
  const lower = folderName.toLowerCase()

  if (lower.includes('rus') || lower.includes('рус') || lower.includes('озвучк')) {
    return 'ru'
  }
  if (lower.includes('eng') || lower.includes('english')) {
    return 'en'
  }
  if (lower.includes('jpn') || lower.includes('jap') || lower.includes('japan')) {
    return 'ja'
  }

  // Язык не удалось определить по имени папки
  return 'und'
}
