import type { MediaDocument, Track } from '@letar/folder-scan/season'
import { voiceLabels } from './watch'

type Format = 'ass' | 'srt' | 'vtt'
export function subtitleOptions(files: readonly MediaDocument[], tracks: readonly Track[]) {
  const formats = new Map<string, Format>()
  for (const file of files) {
    const ext = file.relativePath.split('.').pop()?.toLowerCase()
    if (ext === 'ass' || ext === 'ssa') { formats.set(file.id, 'ass') }
    else if (ext === 'srt' || ext === 'vtt') { formats.set(file.id, ext) }
  }
  const grouped = new Map<string, { id: string; label: string; format: Format }[]>()
  for (const track of tracks) {
    const format = formats.get(track.id)
    if (track.kind !== 'subtitle' || !format) { continue }
    const options = grouped.get(track.videoId) ?? []
    const type = track.subtitleType === 'signs' ? 'Надписи' : track.subtitleType === 'songs' ? 'Песни' : 'Полные'
    options.push({
      id: track.id,
      format,
      label: [
        type,
        track.groupName,
        track.language === 'und' ? null : track.language,
        format === 'ass' ? null : format.toUpperCase(),
      ].filter(Boolean).join(' · '),
    })
    grouped.set(track.videoId, options)
  }
  for (const options of grouped.values()) {
    const labels = voiceLabels(options.map((t) => t.label))
    options.forEach((t, i) => {
      t.label = labels[i]
    })
  }
  return grouped
}
