import { useEffect, useRef, useState } from 'react'
import { LuArrowLeft, LuDownload, LuVideo } from 'react-icons/lu'
import { albumFrameText } from '../_lib/social-album'
import { type VideoFrames, videoTimeline } from '../_lib/social-video'
import { recordVideo } from '../_lib/social-video-record'

interface Props {
  frames: VideoFrames
  ru: boolean
  back: () => void
}

export function SocialVideo({ frames, ru, back }: Props) {
  const [music, setMusic] = useState(true)
  const [motion, setMotion] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [elapsed, setElapsed] = useState<number>()
  const [error, setError] = useState(false)
  const [file, setFile] = useState<{ url: string; extension: string }>()
  const job = useRef<AbortController | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const backButton = useRef<HTMLButtonElement>(null)
  const scenes = videoTimeline(frames)
  const duration = Math.ceil(scenes[scenes.length - 1].end)
  const recording = elapsed !== undefined
  const supported = typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream

  useEffect(() => {
    backButton.current?.focus()
    return () => job.current?.abort()
  }, [])

  useEffect(() => () => {
    if (file) { URL.revokeObjectURL(file.url) }
  }, [file])

  function stop(failed = false) {
    job.current?.abort()
    job.current = null
    setElapsed(undefined)
    setError(failed)
    setFile(undefined)
  }

  async function start() {
    if (job.current || !canvas.current) { return }
    const controller = new AbortController()
    job.current = controller
    setElapsed(0)
    setError(false)
    const timer = setTimeout(() => stop(true), (duration + 12) * 1000)
    const onVisibility = () => {
      if (document.hidden && job.current === controller) { stop(true) }
    }
    const { signal } = controller
    document.addEventListener('visibilitychange', onVisibility, { signal })
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
    try {
      const blob = await recordVideo(canvas.current, frames, motion, music, signal, setElapsed)
      if (signal.aborted) { return }
      setFile({ url: URL.createObjectURL(blob), extension: blob.type === 'video/mp4' ? 'mp4' : 'webm' })
    } catch {
      if (!signal.aborted) { setError(true) }
    } finally {
      if (job.current === controller) {
        controller.abort()
        job.current = null
        setElapsed(undefined)
      }
    }
  }

  return (
    <div className="album-layout">
      <div className="album-preview">
        <div className="album-picture" data-format="story" hidden={!recording && !file}>
          <canvas ref={canvas} hidden={!recording} aria-hidden />
          {file && (
            <video
              aria-label={ru ? 'Готовое видео' : 'Finished video'}
              controls
              playsInline
              src={file.url}
              onError={() => stop(true)}
            />
          )}
        </div>
        <ol className="album-script" hidden={recording || !!file}>
          {scenes.map(({ frame }) => <li key={frame.id}>{albumFrameText(frame)}</li>)}
        </ol>
      </div>
      <div className="album-controls">
        <div className="hz-row">
          <button ref={backButton} type="button" className="hz-chip" onClick={back}>
            <LuArrowLeft aria-hidden />
            {ru ? 'К карточкам' : 'Back to cards'}
          </button>
          <span className="hz-note">{'9∶16 · ' + duration + (ru ? ' с' : ' s')}</span>
        </div>
        {file && (
          <a className="hz-button" download={'archetest.' + file.extension} href={file.url}>
            <LuDownload aria-hidden />
            {(ru ? 'Скачать видео · ' : 'Download video · ') + file.extension.toUpperCase()}
          </a>
        )}
        {recording && (
          <>
            <progress aria-label={ru ? 'Запись' : 'Recording'} max={duration} value={elapsed} />
            <button type="button" className="hz-chip" onClick={() => stop()}>
              {ru ? 'Отменить сборку' : 'Cancel recording'}
            </button>
          </>
        )}
        <p className="hz-note" role="status">
          {file
            ? (ru
              ? 'Видео готово. Измените настройки, чтобы собрать его заново.'
              : 'Video ready. Change the settings to create a new version.')
            : ru
            ? 'Собираем видео прямо на устройстве. Оставьте вкладку открытой до конца записи. Опубликовать файл сможете только вы.'
            : 'Made on this device. Keep this tab in view until recording finishes. Only you decide where to post the file.'}
        </p>
        <label className="album-confirm">
          <input
            type="checkbox"
            checked={music}
            disabled={recording}
            onChange={(event) => {
              stop()
              setMusic(event.target.checked)
            }}
          />
          {ru ? 'Музыка' : 'Music'}
        </label>
        <label className="album-confirm">
          <input
            type="checkbox"
            checked={motion}
            disabled={recording}
            onChange={(event) => {
              stop()
              setMotion(event.target.checked)
            }}
          />
          {ru ? 'Движение панорамы' : 'Moving landscape'}
        </label>
        {!supported && (
          <p className="hz-error" role="alert">
            {ru
              ? 'Браузер не поддерживает запись видео. Карточки можно сохранить в PNG.'
              : 'Video recording is unavailable in this browser. You can still save PNGs.'}
          </p>
        )}
        {error && (
          <p className="hz-error" role="alert">
            {ru
              ? 'Запись прервалась. Карточки сохранены. Оставьте вкладку на экране, отключите музыку или сократите серию.'
              : 'Recording stopped. Your cards are intact. Keep this tab in view, turn off music or shorten the series.'}
          </p>
        )}
        {!recording && !file && supported && (
          <button type="button" className="hz-button" onClick={() => void start()}>
            <LuVideo aria-hidden />
            {error ? (ru ? 'Повторить' : 'Retry') : (ru ? 'Собрать видео' : 'Create video')}
          </button>
        )}
      </div>
    </div>
  )
}
