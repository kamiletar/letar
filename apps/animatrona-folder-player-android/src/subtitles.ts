import type { MediaDocument, Track } from '@letar/folder-scan/season'
import { voiceLabels } from './watch'

export function subtitleOptions(files: readonly MediaDocument[], tracks: readonly Track[]) {
  const allowed = new Set(files.filter((file) => /\.(ass|ssa)$/i.test(file.relativePath)).map((file) => file.id))
  const grouped = new Map<string, { id: string; label: string }[]>()
  for (const track of tracks) {
    if (track.kind !== 'subtitle' || !allowed.has(track.id)) { continue }
    const options = grouped.get(track.videoId) ?? []
    const type = track.subtitleType === 'signs' ? 'Надписи' : track.subtitleType === 'songs' ? 'Песни' : 'Полные'
    options.push({
      id: track.id,
      label: [type, track.groupName, track.language === 'und' ? null : track.language].filter(Boolean).join(' · '),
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
