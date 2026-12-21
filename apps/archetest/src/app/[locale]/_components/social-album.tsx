'use client'

import { Dialog, Portal } from '@chakra-ui/react'
import Image from 'next/image'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { LuArrowLeft, LuArrowRight, LuDownload, LuPlus, LuShare2, LuVideo, LuX } from 'react-icons/lu'
import type { PersonalityTypeCode } from '../_data/personality-types'
import {
  type AlbumFormat,
  albumFrames,
  albumWidth,
  type DraftFrame,
  type FrameId,
  layouts,
  makeAlbum,
  moveFrame,
} from '../_lib/social-album'
import './social-album.css'
import { SocialVideo } from './social-video'

interface Props {
  code?: PersonalityTypeCode
  locale: string
}

/** Предпросмотр и оба способа экспорта используют одни и те же файлы. */
function useImages(frames: ReturnType<typeof albumFrames>, format: AlbumFormat) {
  const [attempt, retry] = useState(0)
  const [result, setResult] = useState<{
    frames: typeof frames
    format: AlbumFormat
    attempt: number
    signal?: AbortSignal
    images?: { file: File; url: string }[]
    error?: 'length' | 'render'
  }>()
  const blank = frames.find((frame) => !frame.text)
  useEffect(() => {
    if (blank) { return }
    const controller = new AbortController()
    let urls: string[] = []
    const timer = setTimeout(async () => {
      try {
        const { renderAlbum } = await import('../_lib/social-album-render')
        const files = await renderAlbum(frames, format, controller.signal)
        if (controller.signal.aborted) { return }
        urls = files.map((file) => URL.createObjectURL(file))
        setResult({
          frames,
          format,
          attempt,
          signal: controller.signal,
          images: files.map((file, i) => ({ file, url: urls[i] })),
        })
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ frames, format, attempt, error: error instanceof RangeError ? 'length' : 'render' })
        }
      }
    }, 160)
    return () => {
      clearTimeout(timer)
      controller.abort()
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [frames, format, attempt, blank])
  const current = result?.frames === frames && result.format === format && result.attempt === attempt
    ? result
    : undefined
  return { ...current, blank, retry: () => retry(attempt + 1) }
}

function shareAvailable(files: File[]) {
  try {
    return files.length > 0 && !!navigator.share && !!navigator.canShare?.({ files })
  } catch {
    return false
  }
}

function AlbumEditor({ code, locale, video, setVideo }: Props & { video: boolean; setVideo: (open: boolean) => void }) {
  const ru = locale === 'ru'
  const [draft, setDraft] = useState(() => makeAlbum(code, locale))
  const [format, setFormat] = useState<AlbumFormat>('album')
  const [active, setActive] = useState<FrameId>('cover')
  const [confirmed, confirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  const textId = useId()
  const checkId = useId()
  const videoButton = useRef<HTMLButtonElement>(null)
  const frames = useMemo(() => albumFrames(draft, locale), [draft, locale])
  const { images, error, blank, retry, signal } = useImages(frames, format)
  const dimensions = { width: albumWidth, height: layouts[format].height, unoptimized: true }
  const files = images?.map(({ file }) => file) ?? []
  const index = frames.findIndex((frame) => frame.id === active)
  const image = images?.[index]
  const selected = draft.find((frame) => frame.id === active)!
  const canSave = confirmed && !!image && !busy
  const formats = {
    album: ru ? 'Альбом 4∶5' : 'Album 4∶5',
    square: ru ? 'Квадрат 1∶1' : 'Square 1∶1',
    story: ru ? 'Истории 9∶16' : 'Stories 9∶16',
  }
  const titles = {
    cover: ru ? 'Обложка' : 'Cover',
    strength: ru ? 'Сильная сторона' : 'Strength',
    scene: ru ? 'Ситуация' : 'Situation',
    example: ru ? 'Мой пример' : 'My example',
    request: ru ? 'Просьба' : 'Request',
    question: ru ? 'Вопрос' : 'Question',
  }

  function change(next: DraftFrame[]) {
    setDraft(next)
    confirm(false)
    setFeedback('')
  }

  function toggle(frame: DraftFrame) {
    const next = frame.included ? frames[index + 1] ?? frames[index - 1] : frame
    if (!next) { return }
    setActive(next.id)
    change(draft.map((item) => item === frame ? { ...item, included: !item.included } : item))
  }

  async function send(share: boolean) {
    if (!canSave || !signal) { return }
    setBusy(true)
    setFeedback('')
    try {
      if (share) { await navigator.share({ files }) }
      else {
        const { saveAlbum } = await import('../_lib/social-album-render')
        await saveAlbum(files, signal)
      }
    } catch (reason) {
      const cancel = reason instanceof DOMException && reason.name === 'AbortError'
      setFeedback(
        cancel
          ? (ru ? 'Отправка отменена. Выбор сохранён.' : 'Sharing cancelled. Your selection is unchanged.')
          : (ru
            ? 'Не получилось. Выбор сохранён. Скачайте PNG по одному или повторите попытку.'
            : 'That didn’t work. Your selection is unchanged. Download individual PNGs or try again.'),
      )
    } finally {
      setBusy(false)
    }
  }

  const problem = blank
    ? (ru
      ? 'Добавьте текст или уберите кадр «' + titles[blank.id] + '».'
      : 'Add text or remove “' + titles[blank.id] + '”.')
    : error === 'length'
    ? (ru ? 'Текст не помещается. Сократите длинную фразу.' : 'Text does not fit. Shorten the longest phrase.')
    : error
    ? (ru ? 'Не удалось создать PNG. Ваши правки сохранены.' : 'Couldn’t create the PNGs. Your edits are safe.')
    : ''

  return (
    <>
      <div className="album-heading hz-row">
        <Dialog.Title asChild>
          <h2 className="hz-chapter">{ru ? 'Вот такой я' : 'This is me'}</h2>
        </Dialog.Title>
        <Dialog.CloseTrigger className="hz-chip" aria-label={ru ? 'Закрыть' : 'Close'}>
          <LuX aria-hidden />
        </Dialog.CloseTrigger>
      </div>
      <Dialog.Description className="hz-note">
        {ru
          ? 'Бесплатные PNG и видео. В кадрах только видимый текст и рисунок. Доступ к профилю остаётся закрытым.'
          : 'Free PNGs and video. Just the words and artwork you see. Your profile stays private.'}
      </Dialog.Description>
      {video && (
        <SocialVideo
          frames={frames}
          ru={ru}
          back={() => {
            setVideo(false)
            requestAnimationFrame(() => videoButton.current?.focus())
          }}
        />
      )}
      <div className="album-layout" hidden={video}>
        <div className="album-preview">
          <div className="album-picture" data-format={format} aria-busy={!image && !problem}>
            {image
              ? (
                <Image
                  {...dimensions}
                  src={image.url}
                  alt={[frames[index].text, frames[index].address].filter(Boolean).join(' ')}
                />
              )
              : <p role="status">{problem || (ru ? 'Готовим PNG…' : 'Preparing PNGs…')}</p>}
          </div>
          <div className="album-strip" role="group" aria-label={ru ? 'Порядок кадров' : 'Frame order'}>
            {frames.map((frame, i) => (
              <button
                key={frame.id}
                type="button"
                onClick={() => setActive(frame.id)}
                aria-label={(i + 1) + ' · ' + titles[frame.id]}
                aria-pressed={frame.id === active}
              >
                {images && <Image {...dimensions} src={images[i].url} alt="" />}
                <span>{i + 1}</span>
              </button>
            ))}
          </div>
        </div>
        <fieldset className="album-controls" disabled={busy}>
          <div className="hz-row" role="group" aria-label={ru ? 'Формат' : 'Format'}>
            {(Object.keys(formats) as AlbumFormat[]).map((key) => (
              <button
                type="button"
                className="hz-chip"
                aria-pressed={format === key}
                key={key}
                onClick={() => {
                  setFormat(key)
                  confirm(false)
                  setFeedback('')
                }}
              >
                {formats[key]}
              </button>
            ))}
          </div>
          <p className="hz-note">
            {draft.some((frame) => frame.id === 'strength')
              ? (ru
                ? 'Это варианты фраз по выбранной черте. Оставьте то, что узнаёте в себе.'
                : 'These are suggestions based on your selected trait. Keep what feels true to you.')
              : (ru
                ? 'Здесь общие фразы без выводов по шкалам. Добавьте свой пример.'
                : 'These are general suggestions without trait interpretations. Add your own example.')}
          </p>
          <div>
            <div className="album-heading hz-row">
              <label htmlFor={textId}>{index + 1} / {frames.length} · {titles[active]}</label>
              <span className="hz-note">{selected.text.length} / 130</span>
            </div>
            <textarea
              id={textId}
              className="hz-field"
              value={selected.text}
              maxLength={130}
              rows={3}
              onChange={(event) =>
                change(draft.map((frame) => frame === selected ? { ...frame, text: event.target.value } : frame))}
            />
          </div>
          <div className="hz-row">
            <button
              type="button"
              className="hz-chip"
              aria-label={ru ? 'Переместить влево' : 'Move left'}
              disabled={!index}
              onClick={() => change(moveFrame(draft, active, -1))}
            >
              <LuArrowLeft aria-hidden />
            </button>
            <button
              type="button"
              className="hz-chip"
              aria-label={ru ? 'Переместить вправо' : 'Move right'}
              disabled={index === frames.length - 1}
              onClick={() => change(moveFrame(draft, active, 1))}
            >
              <LuArrowRight aria-hidden />
            </button>
            <button type="button" className="hz-link" disabled={frames.length === 1} onClick={() => toggle(selected)}>
              <LuX aria-hidden />
              {ru ? 'Убрать кадр' : 'Remove frame'}
            </button>
          </div>
          {draft.some((frame) => !frame.included) && (
            <div className="hz-row">
              {draft.filter((frame) => !frame.included).map((frame) => (
                <button
                  key={frame.id}
                  type="button"
                  className="hz-chip"
                  onClick={() => toggle(frame)}
                >
                  <LuPlus aria-hidden />
                  {titles[frame.id]}
                </button>
              ))}
            </div>
          )}
          {problem && (
            <p className="hz-error" role="alert">
              {problem}{' '}
              {error === 'render' && (
                <button type="button" className="hz-link" onClick={retry}>{ru ? 'Повторить' : 'Retry'}</button>
              )}
            </p>
          )}
          <div className="album-confirm">
            <input
              type="checkbox"
              id={checkId}
              checked={confirmed}
              disabled={!image}
              onChange={(event) => confirm(event.target.checked)}
            />
            <label htmlFor={checkId}>
              {ru
                ? 'Подтверждаю все фразы и хочу сказать это от своего лица.'
                : 'I’ve reviewed every frame and want to say this in my own words.'}
            </label>
          </div>
          <div className="hz-row" aria-busy={busy}>
            <button
              ref={videoButton}
              type="button"
              className="hz-chip"
              disabled={!canSave}
              onClick={() => setVideo(true)}
            >
              <LuVideo aria-hidden />
              {ru ? 'Вертикальное видео' : 'Vertical video'}
            </button>
            {frames.length > 1 && (
              <button
                type="button"
                className="hz-button"
                disabled={!canSave}
                onClick={() => void send(false)}
              >
                <LuDownload aria-hidden />
                {ru ? 'Скачать все · ZIP' : 'Download all · ZIP'}
              </button>
            )}
            <a
              className={frames.length > 1 ? 'hz-chip' : 'hz-button'}
              aria-disabled={!canSave}
              download={image?.file.name}
              href={canSave ? image.url : undefined}
            >
              <LuDownload aria-hidden />
              {(ru ? 'Скачать ' : 'Download ') + frames[index].fileName}
            </a>
            {shareAvailable(files) && (
              <button
                type="button"
                className="hz-chip"
                disabled={!canSave}
                onClick={() => void send(true)}
              >
                <LuShare2 aria-hidden />
                {ru ? 'Отправить PNG' : 'Share PNGs'}
              </button>
            )}
          </div>
          {feedback && <p className="hz-note" role="status">{feedback}</p>}
        </fieldset>
      </div>
    </>
  )
}

export function SocialAlbum(props: Props) {
  const [video, setVideo] = useState(false)
  return (
    <Dialog.Root
      lazyMount
      size="xl"
      scrollBehavior="outside"
      onOpenChange={({ open }) => {
        if (!open) { setVideo(false) }
      }}
    >
      <Dialog.Trigger className="hz-chip" data-print-hide="" data-album-open="">
        <LuShare2 aria-hidden />
        {props.locale === 'ru' ? 'Поделиться карточками' : 'Share cards'}
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content data-horizon="auto" className="social-album" data-print-hide="">
            <AlbumEditor {...props} video={video} setVideo={setVideo} />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
