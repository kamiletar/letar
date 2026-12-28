import type { Track } from './matcher'

type Kind = Track['kind']
type Preference = 'off' | (Pick<Track, 'language' | 'groupName' | 'subtitleType'> & { trackId?: string })

/** Синхронный снимок настроек. Сохранение на диск реализует приложение. */
export interface PreferenceStore {
  read(key: string): Preference | null | undefined
  write(key: string, value: Preference | null): void
}

export type TrackChoice = { status: 'selected'; track: Track } | { status: 'unset' | 'missing' | 'ambiguous' | 'off' }

const group = (name?: string) => name?.trim().toLowerCase()

/** Для всей папки запоминаем признаки, для ручного исправления серии — конкретный файл. */
export function trackPreferences(store: PreferenceStore, folderId: string) {
  const key = (kind: Kind, videoId?: string) => JSON.stringify([folderId, kind, videoId ?? null])

  function choose(kind: Kind, track: Track | 'off' | null, videoId?: string) {
    if (track === null || track === 'off') {
      store.write(key(kind, videoId), track)
      return
    }
    if (track.kind !== kind || (videoId !== undefined && track.videoId !== videoId)) {
      throw new Error('Дорожка не относится к выбранной серии или типу')
    }
    const { language, groupName, subtitleType } = track
    store.write(key(kind, videoId), {
      language,
      groupName,
      subtitleType,
      ...(videoId === undefined ? {} : { trackId: track.id }),
    })
  }

  function resolve(videoId: string, tracks: readonly Track[]) {
    function select(kind: Kind): TrackChoice {
      const pref = store.read(key(kind, videoId)) ?? store.read(key(kind))
      if (!pref) { return { status: 'unset' } }
      if (pref === 'off') { return { status: 'off' } }
      const matches = tracks.filter((t) =>
        t.videoId === videoId && t.kind === kind
        && (pref.trackId === undefined || pref.trackId === t.id)
        && group(t.groupName) === group(pref.groupName) && t.language === pref.language
        && t.subtitleType === pref.subtitleType
      )
      if (matches.length !== 1) { return { status: matches.length ? 'ambiguous' : 'missing' } }
      return { status: 'selected', track: matches[0] }
    }
    return { audio: select('audio'), subtitle: select('subtitle') }
  }
  return { choose, resolve }
}
