import { type AudioTrack, SyncVideoPlayer, type SyncVideoPlayerRef } from '@letar/exoplayer-sync'
import { WATCH_POLICY } from '@letar/folder-scan/season'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AppState, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { History } from './history'
import type { ScanState } from './scan'
import { localSource, playbackFailure, sameSource, seekTarget, voiceLabels } from './watch'

type Index = Extract<ScanState, { status: 'ready' }>['index']
function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
}
function Action({ label, run, active = false }: { label: string; run: () => void; active?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={run}
      style={[styles.button, active && styles.active]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  )
}
export function Watch(
  { index, id, close, history, persist, collection }: {
    collection: string
    history?: History | null
    persist?: () => Promise<boolean>
    index: Index
    id: string
    close: () => void
  },
) {
  const audio = index.tracks.filter((t) => t.videoId === id && t.kind === 'audio')
  const candidates = useMemo(() => index.manual.get(id), [index, id])
  const [voice, setVoice] = useState<string | undefined>(() =>
    history
      ? history.voice(id, audio, candidates.map((t) => t.id), collection)
      : audio.length === 1 && !candidates.length
      ? audio[0].id
      : undefined
  )
  const [embedded, setEmbedded] = useState<AudioTrack[]>([])
  const [track, setTrack] = useState<string | undefined>(() => history?.embedded(id))
  const labels = voiceLabels(audio.map((t, i) => t.groupName || 'Дорожка ' + (i + 1) + ' · ' + t.language))
  const names = voiceLabels(
    embedded.map((t) =>
      [t.title, t.language === 'und' ? '' : t.language].filter(Boolean).join(' · ') || 'Встроенный звук'
    ),
  )
  const [paused, setPaused] = useState(true)
  const [position, setPosition] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState('')
  const restored = useRef(false)
  const latest = useRef({ time: 0, duration: 0, savedAt: 0 })
  function checkpoint(time: number, force = false) {
    const value = latest.current
    value.time = time
    if (!history || !persist || (!force && Date.now() - value.savedAt < WATCH_POLICY.saveInterval)) { return }
    value.savedAt = Date.now()
    if (value.duration > 0) { history.save(id, time, value.duration, value.savedAt) }
    void persist().catch(() => setError('Не удалось сохранить позицию просмотра.'))
  }
  function leave() {
    checkpoint(latest.current.time, true)
    close()
  }
  const ref = useRef<SyncVideoPlayerRef>(null)
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      leave()
      return true
    })
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        checkpoint(latest.current.time, true)
        setPaused(true)
      }
    })
    return () => {
      back.remove()
      sub.remove()
    }
  }, [close])
  function seek(seconds: number) {
    const target = seekTarget(seconds, duration)
    ref.current?.seek(target)
  }
  function select(next?: string, embeddedId = track) {
    if (voice === next && embeddedId === track) { return }
    history?.choose(id, next, audio, embeddedId, collection)
    checkpoint(latest.current.time, true)
    setTrack(embeddedId)
    setError('')
    setVoice(next)
  }
  return (
    <View style={styles.page}>
      <SyncVideoPlayer
        ref={ref}
        {...localSource(id, voice)}
        embeddedTrackId={voice ? undefined : track}
        onAudioTracks={(event) => {
          if (!sameSource(event, id, voice) || voice) { return }
          setEmbedded(event.tracks)
        }}
        paused={paused}
        style={styles.video}
        onLoad={(e) => {
          if (e.duration <= 0) { return }
          setDuration(e.duration)
          latest.current.duration = e.duration
          if (!restored.current) {
            restored.current = true
            const resume = history?.resume(id) ?? 0
            if (resume > 0 && resume < e.duration) {
              latest.current.time = resume
              ref.current?.seek(resume)
            }
          }
        }}
        onProgress={(e) => {
          if (restored.current) {
            setPosition(e.currentTime)
            checkpoint(e.currentTime)
          }
        }}
        onSeek={(e) => {
          setPosition(e.currentTime)
          checkpoint(e.currentTime, true)
        }}
        onEnd={() => {
          setPaused(true)
          checkpoint(duration, true)
          setPosition(duration)
        }}
        onError={(e) => {
          if (!sameSource(e, id, voice)) { return }
          setPaused(true)
          setError(playbackFailure(e.code) + (voice ? ' Выберите встроенный звук.' : ''))
        }}
      />
      {error ? <Text accessibilityRole="alert" style={styles.label}>{error}</Text> : null}
      <ScrollView horizontal style={styles.strip} contentContainerStyle={styles.panel}>
        <Action label="К сериям" run={leave} />
        <Action label="−10 с" run={() => seek(position - 10)} />
        <Action
          label={paused ? 'Смотреть' : 'Пауза'}
          run={() => {
            if (duration && position >= duration) { seek(0) }
            if (!paused) { checkpoint(latest.current.time, true) }
            setPaused(!paused)
          }}
        />
        <Action label="+10 с" run={() => seek(position + 10)} />
        <Text style={styles.label}>{clock(position)} / {clock(duration)}</Text>
        <Pressable
          accessibilityRole="adjustable"
          accessibilityLabel="Позиция видео"
          style={styles.timeline}
          onPress={(e) => seek(duration * e.nativeEvent.locationX / 180)}
        >
          <View pointerEvents="none" style={styles.rail}>
            <View style={[styles.fill, { width: duration ? seekTarget(position, duration) * 180 / duration : 0 }]} />
          </View>
        </Pressable>
      </ScrollView>
      <ScrollView horizontal style={styles.strip} contentContainerStyle={styles.panel}>
        {embedded.length > 1
          ? embedded.map((t, i) => (
            <Action
              key={t.id}
              label={'Встроенная · ' + names[i]}
              active={!voice && t.selected}
              run={() => select(undefined, t.id)}
            />
          ))
          : <Action label="Встроенный звук" active={!voice} run={() => select()} />}
        {audio.map((t, i) => (
          <Action
            key={t.id}
            label={labels[i]}
            active={voice === t.id}
            run={() => select(t.id)}
          />
        ))}
        {candidates.map((file) => (
          <Action
            key={file.id}
            label={'Проверить · ' + file.relativePath}
            active={voice === file.id}
            run={() => select(file.id)}
          />
        ))}
      </ScrollView>
    </View>
  )
}
const styles = StyleSheet.create({
  page: { flex: 1, paddingTop: 28, paddingBottom: 24, backgroundColor: '#10121a' },
  video: { flex: 1 },
  strip: { flexGrow: 0, flexShrink: 0 },
  panel: { paddingHorizontal: 20, alignItems: 'center', gap: 10, paddingVertical: 2 },
  button: {
    backgroundColor: '#263654',
    minHeight: 48,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 16,
  },
  active: { backgroundColor: '#375a99' },
  label: { color: '#f7f8ff', fontWeight: '600', fontSize: 15 },
  timeline: { width: 180, height: 48, justifyContent: 'center' },
  rail: { height: 6, backgroundColor: '#354766', borderRadius: 3 },
  fill: { height: 6, backgroundColor: '#aac6ff', borderRadius: 3 },
})
