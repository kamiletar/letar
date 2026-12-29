import {
  type AudioTrack,
  GestureOverlay,
  PlayerControls,
  SeekBar,
  SkipActions,
  SyncVideoPlayer,
  TrackMenu,
  TrackSheet,
  useControlsVisibility,
  usePlayerBars,
  usePlayerLevels,
} from '@letar/exoplayer-sync'
import { skipActions } from '@letar/folder-scan/season'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AppState, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { clock, countdown, NEXT_SECONDS, nextEpisode } from './continuation'
import type { History } from './history'
import { PlaybackLock } from './PlaybackLock'
import type { ScanState } from './scan'
import { usePlaybackPosition } from './usePlaybackPosition'
import { useSegments } from './useSegments'
import {
  audioFallback,
  localSource,
  openPlayerMenu,
  playbackFailure,
  type PlayerMenu,
  recoveryTracks,
  sameSource,
  voiceLabels,
} from './watch'

type Index = Extract<ScanState, { status: 'ready' }>['index']

function NextPrompt(
  { play, cancel, number, locked }: { locked: boolean; play: () => void; cancel: () => void; number: number },
) {
  const [seconds, setSeconds] = useState(NEXT_SECONDS)
  const action = useRef(play)
  useEffect(() => {
    action.current = play
  }, [play])
  useEffect(() =>
    countdown(() => {
      if (AppState.currentState === 'active') { action.current() }
    }, setSeconds), [])
  if (locked) { return null }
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

interface WatchProps {
  locked: boolean
  setLocked: (locked: boolean) => void
  startMode: 'manual' | 'continue' | 'restart' | 'next'
  changeEpisode: (id: string, auto?: boolean) => void
  collection: string
  history?: History | null
  persist?: () => Promise<boolean>
  index: Index
  id: string
  close: () => void
}

// Яркость принадлежит сеансу просмотра. Смена серии пересоздаёт только её плеер.
export function Watch(props: WatchProps) {
  const levels = usePlayerLevels()
  return <Episode key={props.id} {...props} levels={levels} />
}

function Episode(
  { index, id, close, history, persist, collection, changeEpisode, startMode, locked, setLocked, levels }:
    & WatchProps
    & { levels: ReturnType<typeof usePlayerLevels> },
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
  const [menu, setMenu] = useState<PlayerMenu | null>(null)
  const subtitles = index.subtitles.get(id) ?? []
  const [subtitle, setSubtitle] = useState<string | undefined>(() => history?.subtitle(id, index.tracks, collection))
  const [internal, setInternal] = useState<string | undefined>(() => history?.internalSubtitle(id))
  const [textTracks, setTextTracks] = useState<AudioTrack[]>([])
  const internalLabels = voiceLabels(
    textTracks.map((t, i) =>
      [t.title || 'Дорожка ' + (i + 1), t.language === 'und' ? '' : t.language].filter(Boolean).join(' · ')
    ),
  )
  const embeddedOptions = textTracks.map((t, i) => ({
    id: 'inside:' + t.id,
    label: 'Встроенные · ' + internalLabels[i],
  }))
  const episode = index.episodes.find((e) => e.id === id) ?? index.bonusVideos.find((e) => e.id === id)
  const previous = index.episodes[index.episodes.findIndex((e) => e.id === id) - 1]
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
  const [zoom, setZoom] = useState({ scale: 1, x: 0, y: 0 })
  const [muted, setMuted] = useState(false)
  const [paused, setPaused] = useState(true)
  const [panelHeight, setPanelHeight] = useState(0)
  const [videoHeight, setVideoHeight] = useState(0)
  const [cover, setCover] = useState(false)
  const [speed, setSpeed] = useState(1)
  const controls = useControlsVisibility({ isPaused: paused, isLocked: locked })
  const [failure, setFailure] = useState('')
  const safe = usePlayerBars(!locked && (!!failure || controls.visible))
  const [error, setError] = useState('')
  const { ref, position, duration, playback, load, seek } = usePlaybackPosition({ id, history, persist }, setError)
  const { flush } = playback
  const reference = next
    ?? (previous && episode && previous.season === episode.season && !episode.isBonus ? previous : undefined)
  const segments = useSegments(id, reference?.id, duration)
  function go(target: string, auto = !paused) {
    playback.leave()
    changeEpisode(target, auto)
  }
  function leave() {
    playback.leave()
    close()
  }
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!locked) { leave() }
      return true
    })
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        setEnded(false)
        flush()
        setPaused(true)
      }
    })
    return () => {
      back.remove()
      sub.remove()
    }
  }, [close, locked])
  function togglePlay() {
    if (duration && position >= duration) { seek(0) }
    if (!paused) { flush() }
    setPaused(!paused)
  }
  function select(next?: string, embeddedId = track) {
    if (voice === next && embeddedId === track) { return }
    if (next || embedded.length) { history?.choose(id, next, audio, embeddedId, collection) }
    flush()
    setTrack(embeddedId)
    setFailure('')
    setError('')
    setVoice(next)
  }
  function chooseAudio(key: string) {
    setMenu(null)
    setMuted(key === 'mute')
    if (key === 'mute') { return }
    if (key === 'reset') {
      history?.resetManual(id)
      setVoice(history?.voice(id, audio, candidates.map((t) => t.id), collection))
      setError('')
      flush()
      return
    }
    if (key === 'embedded') { select() }
    else if (key.startsWith('embedded:')) { select(undefined, key.slice(9)) }
    else { select(key) }
  }
  function showMenu(type: PlayerMenu) {
    const next = openPlayerMenu(type, paused)
    if (next.paused) { setPaused(true) }
    setMenu(next.menu)
  }
  return (
    <View style={styles.background}>
      <View style={styles.page} onLayout={(e) => setVideoHeight(e.nativeEvent.layout.height)}>
        <SyncVideoPlayer
          ref={ref}
          {...localSource(id, voice)}
          rate={speed}
          resizeMode={cover ? 'cover' : 'contain'}
          subtitleBottomFraction={internal && controls.visible && !locked && videoHeight
            ? (panelHeight + 4) / videoHeight
            : 0.08}
          embeddedSubtitleId={internal}
          subtitleSource={internal ? undefined : subtitle}
          subtitleFormat={subtitles.find((t) => t.id === subtitle)?.format}
          subtitleFps={fps}
          onInterrupted={(time) => {
            setPaused(true)
            playback.interrupt(time)
          }}
          onSubtitleError={(source) => {
            if (source !== subtitle) { return }
            setSubtitle(undefined)
            setSubtitleError(true)
          }}
          embeddedTrackId={voice ? undefined : track}
          onAudioTracks={(event) => {
            if (!sameSource(event, id, voice)) { return }
            setTextTracks(event.subtitles ?? [])
            if (voice) { return }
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
              flush()
            }
          }}
          muted={muted}
          volumeBoost={levels.volumeBoost}
          paused={paused}
          style={{
            ...styles.video,
            transform: [{ scale: zoom.scale }, { translateX: zoom.x }, { translateY: zoom.y }],
          }}
          onLoad={(e) => {
            if (e.duration <= 0) { return }
            if (voice) {
              lastWorking.current = voice
              failedVoice.current = undefined
            }
            if (
              load(e.duration, startMode === 'restart') && startMode !== 'manual' && AppState.currentState === 'active'
            ) {
              setPaused(false)
            }
          }}
          onProgress={(e) => playback.progress(e.currentTime)}
          onSeek={playback.confirm}
          onEnd={() => {
            setPaused(true)
            playback.finish()
            if (next && !paused && AppState.currentState === 'active') { setEnded(true) }
          }}
          onError={(e) => {
            if (!sameSource(e, id, voice)) { return }
            setPaused(true)
            failedVoice.current = voice
            if (voice === lastWorking.current) { lastWorking.current = undefined }
            setEnded(false)
            setMenu(null)
            setFailure(playbackFailure(e.code))
          }}
        />
        {!locked && !failure && !menu && !ended && (
          <GestureOverlay
            formatDuration={clock}
            onStart={levels.refresh}
            volume={levels.volume}
            volumeBoost={levels.volumeBoost}
            onVolumeChange={levels.setVolume}
            onVolumeBoostChange={levels.setVolumeBoost}
            brightness={levels.brightness}
            onBrightnessChange={levels.setBrightness}
            zoomScale={zoom.scale}
            onZoomChange={(scale, x, y) => setZoom({ scale, x, y })}
            playbackSpeed={speed}
            onSpeedChange={setSpeed}
            currentTime={position}
            duration={duration}
            onSeek={seek}
            onTogglePlay={togglePlay}
            onToggleControls={controls.toggle}
          />
        )}
        {noEmbedded && !voice && !error && !failure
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
        {locked
          ? (
            <PlaybackLock
              top={safe.top}
              right={safe.right}
              unlock={() => {
                setLocked(false)
                controls.show()
              }}
            />
          )
          : failure
          ? (
            <ScrollView
              style={[StyleSheet.absoluteFill, styles.background]}
              contentContainerStyle={{
                flexGrow: 1,
                justifyContent: 'center',
                alignItems: 'center',
                paddingTop: safe.top + 16,
                paddingBottom: safe.bottom + 16,
                paddingLeft: safe.left + 20,
                paddingRight: safe.right + 20,
              }}
            >
              <View style={styles.failure}>
                <Text accessibilityRole="alert" style={styles.label}>{failure}</Text>
                <Pressable accessibilityRole="button" onPress={leave} style={styles.returnButton}>
                  <Text style={styles.returnLabel}>Вернуться к видео в папке</Text>
                </Pressable>
                {recoveryTracks(choices, voice).map((option) => (
                  <Pressable
                    key={option.id}
                    accessibilityRole="button"
                    style={styles.alternative}
                    onPress={() => chooseAudio(option.id)}
                  >
                    <Text style={styles.label}>Попробовать · {option.label}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          )
          : (
            <PlayerControls
              visible={controls.visible}
              safe={safe}
              onPanelHeight={setPanelHeight}
              title={collection || episode?.relativePath || 'Animatrona Player'}
              subtitle={episode && episode.episodeNumber !== null
                ? 'Эпизод ' + episode.episodeNumber
                : episode?.relativePath ?? ''}
              seekBar={
                <View style={styles.panel}>
                  <Text style={styles.label}>{clock(position)}</Text>
                  <SeekBar currentTime={position} duration={duration} onSeek={seek} onFeedback={controls.show} />
                  <Text style={styles.label}>{clock(duration)}</Text>
                </View>
              }
              back={leave}
              lock={() => setLocked(true)}
              playing={!paused}
              play={togglePlay}
              jump={(delta) => {
                controls.show()
                seek(position + delta)
              }}
              previous={previous ? () => go(previous.id) : undefined}
              next={next ? () => go(next.id) : undefined}
              tracks={() => showMenu('tracks')}
              cover={cover}
              resize={() => {
                setZoom({ scale: 1, x: 0, y: 0 })
                setCover(!cover)
                controls.show()
              }}
              speed={speed}
              changeSpeed={() => showMenu('speed')}
              moreLabel="Выбрать серию"
              more={() => showMenu('episode')}
            />
          )}
        {!locked && !menu && !ended && !error && !failure && (
          <SkipActions
            controlsVisible={controls.visible}
            actions={skipActions(segments, position, !!next)}
            select={(target) => {
              if (target === 'next') {
                if (next) {
                  playback.finish()
                  go(next.id, true)
                }
              } else { seek(target) }
            }}
          />
        )}
        {menu === 'speed' && (
          <TrackMenu
            title="Скорость воспроизведения"
            selected={String(speed)}
            options={[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((n) => ({ id: String(n), label: n + '×' }))}
            onSelect={(key) => {
              setSpeed(Number(key))
              setMenu(null)
            }}
            onCancel={() => setMenu(null)}
          />
        )}
        {ended && next && next.episodeNumber !== null && (
          <NextPrompt
            locked={locked}
            number={next.episodeNumber}
            cancel={() => setEnded(false)}
            play={() => go(next.id, true)}
          />
        )}
        {menu === 'tracks' && (
          <TrackSheet
            onClose={() => setMenu(null)}
            audio={{
              selected: muted ? 'mute' : selected,
              options: choices.length ? [{ id: 'mute', label: 'Отключённая дорожка' }, ...choices] : [],
              onSelect: chooseAudio,
            }}
            subtitles={{
              selected: internal ? 'inside:' + internal : subtitle ?? 'off',
              options: [
                { id: 'off', label: 'Отключённая дорожка' },
                ...embeddedOptions,
                ...subtitles.map((t) => ({ ...t, label: 'Внешние · ' + t.label })),
              ],
              extra: subtitles.some((t) => t.format === 'ass')
                ? [{ id: 'fps', label: 'Плавность ASS · ' + (fps ? 'до ' + fps + ' кадров/с' : 'по кадрам видео') }]
                : [],
              onSelect: (key) => {
                if (key === 'fps') {
                  setMenu('fps')
                  return
                }
                setMenu(null)
                setSubtitleError(false)
                const embeddedId = key.startsWith('inside:') ? key.slice(7) : undefined
                setInternal(embeddedId)
                const file = key === 'off' || embeddedId ? undefined : key
                setSubtitle(file)
                history?.chooseSubtitle(id, file, index.tracks, collection, embeddedId)
                flush()
              },
            }}
          />
        )}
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
            onCancel={() => setMenu('tracks')}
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
                  go(next, false)
                }
              }}
            />
          )
          : null}
      </View>
    </View>
  )
}
const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: '#000' },
  page: { flex: 1, backgroundColor: '#000' },
  video: { flex: 1 },
  failure: { width: '100%', maxWidth: 420, backgroundColor: '#1e2334', padding: 20, borderRadius: 16, gap: 16 },
  returnButton: { backgroundColor: '#cabbff', minHeight: 48, padding: 12, justifyContent: 'center', borderRadius: 12 },
  returnLabel: { textAlign: 'center', color: '#231442', fontSize: 16, fontWeight: '600' },
  alternative: { minHeight: 48, justifyContent: 'center' },
  panel: { flexDirection: 'row', paddingHorizontal: 20, alignItems: 'center', gap: 10, paddingVertical: 2 },
  label: { color: '#f7f8ff', fontWeight: '600', fontSize: 15 },
})
