import {
  type PreferenceStore,
  resumeSeconds,
  type Track,
  trackPreferences,
  WATCH_POLICY,
} from '@letar/folder-scan/season'

type Entry = { time: number; duration: number; updatedAt: number }
type Choice = ReturnType<PreferenceStore['read']>
function record(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {}
}
function decode(tree: string, raw: string) {
  try {
    const data = record(JSON.parse(raw))
    if (
      data.version === 2 && data.tree === tree || data.version === 1 && (!data.tree || data.tree === tree)
    ) { return data }
  } catch { /* Повреждённая запись не мешает открыть сезон. */ }
  return {}
}
export function openHistory(tree: string, raw = '', now = Date.now()) {
  const data = decode(tree, raw)
  const later = new Set<string>(Array.isArray(data.later) ? data.later.filter((v) => typeof v === 'string') : [])
  const positions = new Map<string, Entry>()
  function save(id: string, time: number, duration: number, updatedAt = Date.now()) {
    if (
      ![time, duration, updatedAt].every(Number.isFinite) || time < 0 || duration <= 0
      || updatedAt < (positions.get(id)?.updatedAt ?? 0)
    ) { return }
    positions.set(id, { time, duration, updatedAt })
  }
  for (const [id, value] of Object.entries(record(data.positions))) {
    const { time, duration, updatedAt } = record(value)
    if (
      typeof time === 'number' && typeof duration === 'number' && typeof updatedAt === 'number'
      && now - updatedAt < WATCH_POLICY.positionAge
    ) { save(id, time, duration, updatedAt) }
  }
  const choices = new Map<string, Choice>()
  for (const [key, value] of Object.entries(record(data.choices))) {
    const { language, groupName, subtitleType } = record(value)
    if (value === 'off') { choices.set(key, value) }
    else if (typeof language === 'string' && (typeof groupName === 'string' || groupName === undefined)) {
      if (
        subtitleType === undefined || subtitleType === 'full' || subtitleType === 'signs' || subtitleType === 'songs'
      ) {
        choices.set(key, { language, groupName, subtitleType })
      }
    }
  }
  const pref = (collection: string) =>
    trackPreferences(
      { read: (key) => choices.get(key), write: (key, value) => choices.set(key, value) },
      collection ? JSON.stringify([tree, collection]) : tree,
    )
  function strings(input: unknown) {
    const result = new Map<string, string>()
    for (const [key, value] of Object.entries(record(input))) {
      if (typeof value === 'string') {
        result.set(
          key,
          value,
        )
      }
    }
    return result
  }
  const manual = strings(data.manual), builtIn = strings(data.builtIn), internalText = strings(data.internalText)
  type Limit = 0 | 15 | 30 | 60
  let assFps: Limit = data.assFps === 15 || data.assFps === 30 || data.assFps === 60 ? data.assFps : 0
  return {
    get assFps() {
      return assFps
    },
    setAssFps(value: Limit) {
      assFps = value
    },
    tree,
    save,
    progress: (id: string) => positions.get(id),
    later: (id: string) => later.has(id),
    toggleLater(id: string) {
      if (later.has(id)) { later.delete(id) }
      else { later.add(id) }
    },
    embedded: (id: string) => builtIn.get(id),
    resume(id: string, at = Date.now()) {
      const e = positions.get(id)
      return e && at - e.updatedAt < WATCH_POLICY.positionAge ? resumeSeconds(e.time, e.duration) : 0
    },
    latest<T extends { id: string }>(episodes: readonly T[], at = Date.now()) {
      let match: T | undefined
      let updated = -Infinity
      for (const episode of episodes) {
        const e = positions.get(episode.id)
        if (
          e && e.updatedAt > updated && at - e.updatedAt < WATCH_POLICY.positionAge
          && resumeSeconds(e.time, e.duration) > 0
        ) {
          match = episode
          updated = e.updatedAt
        }
      }
      return match
    },
    internalSubtitle: (id: string) => internalText.get(id),
    chooseSubtitle(id: string, file: string | undefined, tracks: Track[], collection = '', internal?: string) {
      if (internal && !file) { internalText.set(id, internal) }
      else { internalText.delete(id) }
      const chosen = tracks.find((t) => t.id === file && t.kind === 'subtitle' && t.videoId === id)
      pref(collection).choose('subtitle', chosen ?? 'off')
    },
    subtitle(id: string, tracks: Track[], collection = '') {
      const choice = pref(collection).resolve(id, tracks).subtitle
      return choice.status === 'selected' ? choice.track.id : undefined
    },
    resetManual: (id: string) => manual.delete(id),
    choose(id: string, audio: string | undefined, tracks: Track[], embedded?: string, collection = '') {
      manual.delete(id)
      if (embedded) { builtIn.set(id, embedded) }
      const found = tracks.find((t) => t.id === audio && t.videoId === id)
      if (audio && !found) { manual.set(id, audio) }
      else { pref(collection).choose('audio', found ?? 'off') }
    },
    voice(id: string, tracks: Track[], candidates: string[], collection = '') {
      const file = manual.get(id)
      if (file && candidates.includes(file)) { return file }
      const choice = pref(collection).resolve(id, tracks).audio
      if (choice.status === 'selected') { return choice.track.id }
      if (choice.status === 'unset' && tracks.length === 1 && !candidates.length) { return tracks[0].id }
      return undefined
    },
    serialize() {
      return JSON.stringify({
        version: 2,
        assFps,
        tree,
        later: [...later],
        positions: Object.fromEntries(positions),
        choices: Object.fromEntries(choices),
        manual: Object.fromEntries(manual),
        internalText: Object.fromEntries(internalText),
        builtIn: Object.fromEntries(builtIn),
      })
    },
  }
}
export type History = ReturnType<typeof openHistory>
