import { AUDIO_EXTENSIONS, hasExtension } from '@letar/folder-scan/media-extensions'
import type { MediaDocument } from './season'
/** Сетевые источники остаются в клиенте Mobile. */
export function localSource(videoSource: string, audioSource?: string) {
  if (
    !videoSource.startsWith('content://') || (audioSource !== undefined && !audioSource.startsWith('content://'))
  ) { throw new Error('Ожидался файл из выбранной папки') }
  return audioSource ? { videoSource, audioSource } : { videoSource }
}
export function seekTarget(seconds: number, duration: number) {
  return Math.max(0, Math.min(seconds, duration))
}
/** Смена встроенной дорожки не переоткрывает повреждённый источник. */
export function recoveryTracks<T extends { id: string }>(choices: T[], voice?: string) {
  return choices.filter(({ id }) =>
    id !== 'reset' && id !== voice && (voice || (id !== 'embedded' && !id.startsWith('embedded:')))
  )
}
export function playbackFailure(code: string) {
  switch (code) {
    case '2005':
    case '2006':
      return 'Файл недоступен. Выберите папку заново.'
    case '3001':
    case '3002':
      return 'Не удалось прочитать данные. Проверьте целостность файла.'
    case '3003':
    case '3004':
    case '4005':
    case '4004':
      return 'Не удалось открыть файл. Возможно, он повреждён или устройство не поддерживает этот формат.'
    default:
      return 'Ошибка воспроизведения. Попробуйте другую дорожку или серию.'
  }
}

export function sameSource(
  event: { videoSource?: string; audioSource?: string | null },
  video: string,
  audio?: string,
) {
  return event.videoSource === video && (event.audioSource ?? undefined) === audio
}
export function voiceLabels(labels: string[]) {
  const counts = new Map<string, number>()
  for (const label of labels) { counts.set(label, (counts.get(label) ?? 0) + 1) }
  return labels.map((label, i) => counts.get(label) === 1 ? label : label + ' · ' + (i + 1))
}

export function manualVoices(
  files: readonly MediaDocument[],
  issues: readonly { trackIds: string[]; candidates: string[] }[],
) {
  const audio = new Map(files.filter((f) => hasExtension(f.relativePath, AUDIO_EXTENSIONS)).map((f) => [f.id, f]))
  return {
    get(videoId: string) {
      const ids = new Set(
        issues.filter((issue) => !issue.candidates.length || issue.candidates.includes(videoId)).flatMap((issue) =>
          issue.trackIds
        ),
      )
      return Array.from(ids, (id) => audio.get(id)).filter((file): file is MediaDocument => !!file)
    },
  }
}

export function audioFallback(embeddedCount: number, last: string | undefined, available: string[]) {
  if (embeddedCount) { return undefined }
  if (last && available.includes(last)) { return last }
  return available.length === 1 ? available[0] : undefined
}

export type PlayerMenu = 'tracks' | 'speed' | 'episode' | 'fps'

export function openPlayerMenu(menu: PlayerMenu, paused: boolean) {
  return { menu, paused: paused || menu === 'episode' || menu === 'speed' }
}
