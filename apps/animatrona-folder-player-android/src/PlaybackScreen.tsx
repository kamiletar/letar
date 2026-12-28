import { type AudioTrack, SeekBar, SyncVideoPlayer, type SyncVideoPlayerRef, TrackMenu } from '@letar/exoplayer-sync'
import { WATCH_POLICY } from '@letar/folder-scan/season'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AppState, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { clock, countdown, NEXT_SECONDS, nextEpisode } from './continuation'
import type { History } from './history'
import type { ScanState } from './scan'
import { audioFallback, localSource, playbackFailure, sameSource, seekTarget, voiceLabels } from './watch'

type Index = Extract<ScanState, { status: 'ready' }>['index']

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
function NextPrompt({ play, cancel, number }: { play: () => void; cancel: () => void; number: number }) {
  const [seconds, setSeconds] = useState(NEXT_SECONDS)
  const action = useRef(play)
  useEffect(() => {
    action.current = play
  }, [play])
  useEffect(() =>
    countdown(() => {
      if (AppState.currentState === 'active') { action.current() }
    }, setSeconds), [])
  return (
    <TrackMenu
      title={'Серия ' + number + ' через ' + seconds + ' с'}
      options={[{ id: 'next', label: 'Смотреть сейчас' }]}
      selected={null}
      onCancel={cancel}
      onSelect={play}
    />
  )
}

export function Watch(
  { index, id, close, history, persist, collection, changeEpisode, startMode }: {
    startMode: 'manual' | 'continue' | 'restart' | 'next'
    changeEpisode: (id: string, auto?: boolean) => void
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
  const failedVoice = useRef<string | undefined>(undefined)
  const lastWorking = useRef<string | undefined>(undefined)
  const [noEmbedded, setNoEmbedded] = useState(false)
  const [embedded, setEmbedded] = useState<AudioTrack[]>([])
  const [track, setTrack] = useState<string | undefined>(() => history?.embedded(id))
  const labels = voiceLabels(audio.map((t, i) => t.groupName || 'Дорожка ' + (i + 1) + ' · ' + t.language))
  const names = voiceLabels(
    embedded.map((t) =>
      [t.title, t.language === 'und' ? '' : t.language].filter(Boolean).join(' · ') || 'Встроенный звук'
    ),
  )
  const [menu, setMenu] = useState<'audio' | 'episode' | 'subtitle' | 'fps' | null>(null)
  const subtitles = index.subtitles.get(id) ?? []
  const [subtitle, setSubtitle] = useState<string | undefined>(() => history?.subtitle(id, index.tracks, collection))
  const next = useMemo(() => nextEpisode(index.episodes, id), [index, id])
  const [ended, setEnded] = useState(false)
  const [fps, setFps] = useState<History['assFps']>(history?.assFps ?? 0)
  const [subtitleError, setSubtitleError] = useState(false)
  const choices = [
    ...(noEmbedded ? [] : embedded.length > 1
      ? embedded.map((t, i) => ({ id: 'embedded:' + t.id, label: 'Встроенная · ' + names[i] }))
      : [{ id: 'embedded', label: 'Встроенный звук' }]),
    ...audio.map((t, i) => ({ id: t.id, label: labels[i] })),
    ...(voice && candidates.some((t) => t.id === voice) ? [{ id: 'reset', label: 'Сбросить привязку' }] : []),
    ...candidates.map((t) => ({ id: t.id, label: 'Проверить · ' + t.relativePath })),
  ]
  const selected = voice ?? (embedded.length > 1 ? 'embedded:' + embedded.find((t) => t.selected)?.id : 'embedded')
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
        setEnded(false)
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
    if (next || embedded.length) { history?.choose(id, next, audio, embeddedId, collection) }
    checkpoint(latest.current.time, true)
    setTrack(embeddedId)
    setError('')
    setVoice(next)
  }
  function chooseAudio(key: string) {
    setMenu(null)
    if (key === 'reset') {
      history?.resetManual(id)
      setVoice(history?.voice(id, audio, candidates.map((t) => t.id), collection))
      setError('')
      checkpoint(latest.current.time, true)
      return
    }
    if (key === 'embedded') { select() }
    else if (key.startsWith('embedded:')) { select(undefined, key.slice(9)) }
    else { select(key) }
  }
  function showMenu(type: 'audio' | 'episode' | 'subtitle') {
    setPaused(true)
    setMenu(type)
  }
  return (
    <View style={styles.page}>
      <SyncVideoPlayer
        ref={ref}
        {...localSource(id, voice)}
        subtitleSource={subtitle}
        subtitleFormat={subtitles.find((t) => t.id === subtitle)?.format}
        subtitleFps={fps}
        onInterrupted={(time) => {
          setPaused(true)
          setPosition(time)
          checkpoint(time, true)
        }}
        onSubtitleError={(source) => {
          if (source !== subtitle) { return }
          setSubtitle(undefined)
          setSubtitleError(true)
        }}
        embeddedTrackId={voice ? undefined : track}
        onAudioTracks={(event) => {
          if (!sameSource(event, id, voice) || voice) { return }
          setEmbedded(event.tracks)
          setNoEmbedded(!event.tracks.length)
          if (!event.tracks.length) {
            const fallback = audioFallback(
              event.tracks.length,
              lastWorking.current,
              audio.map((t) => t.id).filter((key) => key !== failedVoice.current),
            )
            if (fallback) { setVoice(fallback) }
          } else if (lastWorking.current) {
            history?.choose(id, undefined, audio, track, collection)
            checkpoint(latest.current.time, true)
          }
        }}
        paused={paused}
        style={styles.video}
        onLoad={(e) => {
          if (e.duration <= 0) { return }
          if (voice) {
            lastWorking.current = voice
            failedVoice.current = undefined
          }
          setDuration(e.duration)
          latest.current.duration = e.duration
          if (!restored.current) {
            restored.current = true
            const resume = startMode === 'restart' ? 0 : history?.resume(id) ?? 0
            if (resume > 0 && resume < e.duration) {
              latest.current.time = resume
              ref.current?.seek(resume)
            }
            if (startMode !== 'manual' && AppState.currentState === 'active') { setPaused(false) }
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
          if (next && !paused && AppState.currentState === 'active') { setEnded(true) }
        }}
        onError={(e) => {
          if (!sameSource(e, id, voice)) { return }
          setPaused(true)
          failedVoice.current = voice
          if (voice === lastWorking.current) { lastWorking.current = undefined }
          setError(playbackFailure(e.code) + (voice && !noEmbedded ? ' Выберите встроенный звук.' : ''))
        }}
      />
      {noEmbedded && !voice && !error
        ? (
          <Text accessibilityRole="alert" style={styles.label}>
            {choices.length ? 'Встроенного звука нет. Выберите озвучку.' : 'Нет доступных аудиодорожек.'}
          </Text>
        )
        : null}
      {subtitleError
        ? (
          <Text accessibilityRole="alert" style={styles.label}>
            Не удалось открыть субтитры. Выберите другую дорожку.
          </Text>
        )
        : null}
      {error ? <Text accessibilityRole="alert" style={styles.label}>{error}</Text> : null}
      <View style={styles.panel}>
        <Text style={styles.label}>{clock(position)}</Text>
        <SeekBar currentTime={position} duration={duration} onSeek={seek} />
        <Text style={styles.label}>{clock(duration)}</Text>
      </View>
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
        {subtitles.length ? <Action label="Субтитры" active={!!subtitle} run={() => showMenu('subtitle')} /> : null}
        <Action label="Выбрать серию" run={() => showMenu('episode')} />
        {choices.length <= 2 && choices.every((t) => t.label.length < 25)
          ? choices.map((t) => (
            <Action
              key={t.id}
              label={t.label}
              active={selected === t.id}
              run={() => chooseAudio(t.id)}
            />
          ))
          : <Action label="Озвучки" run={() => showMenu('audio')} />}
      </ScrollView>
      {ended && next && next.episodeNumber !== null && (
        <NextPrompt
          number={next.episodeNumber}
          cancel={() => setEnded(false)}
          play={() => changeEpisode(next.id, true)}
        />
      )}
      {menu === 'subtitle'
        ? (
          <TrackMenu
            title="Субтитры"
            selected={subtitle ?? 'off'}
            options={[{ id: 'off', label: 'Выключены' }, ...subtitles, {
              id: 'fps',
              label: 'Плавность ASS · ' + (fps ? 'до ' + fps + ' кадров/с' : 'по кадрам видео'),
            }]}
            onCancel={() => setMenu(null)}
            onSelect={(key) => {
              setMenu(null)
              if (key === 'fps') {
                setMenu('fps')
                return
              }
              setSubtitleError(false)
              const file = key === 'off' ? undefined : key
              setSubtitle(file)
              history?.chooseSubtitle(id, file, index.tracks, collection)
              checkpoint(latest.current.time, true)
            }}
          />
        )
        : null}
      {menu === 'fps' && (
        <TrackMenu
          title="Плавность ASS"
          selected={String(fps)}
          options={[
            { id: '0', label: 'По кадрам видео · сброс' },
            ...[15, 30, 60].map((n) => ({
              id: String(n),
              label: 'До ' + n + ' кадров/с' + (n === 15 ? ' · экономия заряда' : ''),
            })),
          ]}
          onCancel={() => setMenu('subtitle')}
          onSelect={(key) => {
            const value = key === '15' ? 15 : key === '30' ? 30 : key === '60' ? 60 : 0
            setFps(value)
            setMenu(null)
            if (history) {
              history.setAssFps(value)
              void persist?.().then((ok) => {
                if (!ok) { setError('Не удалось сохранить плавность ASS.') }
              }).catch(() => setError('Не удалось сохранить плавность ASS.'))
            }
          }}
        />
      )}
      {menu === 'audio'
        ? (
          <TrackMenu
            title="Озвучки"
            selected={selected}
            options={choices}
            onCancel={() => setMenu(null)}
            onSelect={chooseAudio}
          />
        )
        : null}
      {menu === 'episode'
        ? (
          <TrackMenu
            title="Серии"
            selected={id}
            options={[...index.episodes, ...index.bonusVideos].map((t) => ({ id: t.id, label: t.relativePath }))}
            onCancel={() => setMenu(null)}
            onSelect={(next) => {
              setMenu(null)
              if (next !== id) {
                checkpoint(latest.current.time, true)
                changeEpisode(next)
              }
            }}
          />
        )
        : null}
    </View>
  )
}
const styles = StyleSheet.create({
  page: { flex: 1, paddingTop: 28, paddingBottom: 24, backgroundColor: '#10121a' },
  video: { flex: 1 },
  strip: { flexGrow: 0, flexShrink: 0 },
  panel: { flexDirection: 'row', paddingHorizontal: 20, alignItems: 'center', gap: 10, paddingVertical: 2 },
  button: {
    backgroundColor: '#263654',
    minHeight: 48,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 16,
  },
  active: { backgroundColor: '#375a99' },
  label: { color: '#f7f8ff', fontWeight: '600', fontSize: 15 },
})
