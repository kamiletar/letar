'use client'

import { Dialog, Portal } from '@chakra-ui/react'
import Image from 'next/image'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { LuArrowLeft, LuArrowRight, LuDownload, LuPlus, LuShare2, LuVideo, LuX } from 'react-icons/lu'
import type { PersonalityTypeCode } from '../_data/personality-types'
import {
  buildGuideAlbums,
  GUIDE_FRAME_LIMIT,
  GUIDE_SERIES,
  GUIDE_SERIES_NAMES,
  guideAlbumGraphics,
  type GuideSeries,
} from '../_lib/guide-album'
import type { GuideChapter } from '../_lib/guide-book'
import type { GuideAxis } from '../_lib/guide-profile'
import {
  type AlbumFormat,
  albumFrames,
  albumFrameText,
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
  chapters?: readonly GuideChapter[]
  audience?: 'self' | 'close' | 'work'
  graphicAxes?: readonly GuideAxis[]
}

interface GuideAlbumOptions {
  initial: DraftFrame[]
  series: GuideSeries
  graphics: ReturnType<typeof guideAlbumGraphics>
}

/** Предпросмотр и оба способа экспорта используют одни и те же файлы. */
function useImages(frames: ReturnType<typeof albumFrames>, format: AlbumFormat, limit?: number) {
  const [attempt, retry] = useState(0)
  const [result, setResult] = useState<{
    frames: typeof frames
    format: AlbumFormat
    attempt: number
    signal?: AbortSignal
    images?: { file: File; url: string }[]
    error?: 'length' | 'render'
  }>()
  const blank = frames.find((frame) => !frame.text && !frame.graphic)
  const tooLong = limit !== undefined && frames.some((frame) => frame.text.length > limit)
  useEffect(() => {
    if (blank || tooLong || !frames.length) { return }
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
  }, [frames, format, attempt, blank, tooLong])
  const current = result?.frames === frames && result.format === format && result.attempt === attempt
    ? result
    : undefined
  return { ...current, blank, tooLong, retry: () => retry(attempt + 1) }
}

function shareAvailable(files: File[]) {
  try {
    return files.length > 0 && !!navigator.share && !!navigator.canShare?.({ files })
  } catch {
    return false
  }
}

function GuideComposition({ frames, active, choose, ru }: {
  frames: ReturnType<typeof albumFrames>
  active: FrameId
  choose: (id: FrameId) => void
  ru: boolean
}) {
  return (
    <ol className="album-composition" aria-label={ru ? 'Состав серии' : 'Series contents'}>
      {frames.map((frame) => (
        <li key={frame.id}>
          <button
            type="button"
            className="album-frame-title"
            aria-pressed={frame.id === active}
            onClick={() => choose(frame.id)}
          >
            {frame.heading}
          </button>
          {frame.text && <p className="hz-copy">{frame.text}</p>}
          {frame.graphic && (
            <ul className="album-graphic-values hz-note">
              {frame.graphic.rows.map(({ code, label, percent }, index) => {
                const group = index === 0 ? frame.graphic?.groups?.[0] : index === 3 ? frame.graphic?.groups?.[1] : null
                return (
                  <li key={code}>
                    {group && <strong>{group}</strong>}
                    {label} · {percent}
                  </li>
                )
              })}
            </ul>
          )}
        </li>
      ))}
    </ol>
  )
}

function AlbumEditor(
  { code, locale, video, setVideo, guide }: Props & {
    video: boolean
    setVideo: (open: boolean) => void
    guide?: GuideAlbumOptions
  },
) {
  const ru = locale === 'ru'
  const [draft, setDraft] = useState(() => guide ? guide.initial : makeAlbum(code, locale))
  const [format, setFormat] = useState<AlbumFormat>('album')
  const [active, setActive] = useState<FrameId>(() => draft[0]?.id ?? 'cover')
  const [confirmed, confirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  const textId = useId()
  const checkId = useId()
  const videoButton = useRef<HTMLButtonElement>(null)
  const frameLimit = guide ? GUIDE_FRAME_LIMIT : 130
  const frames = useMemo(() => albumFrames(draft, locale), [draft, locale])
  const { images, error, blank, tooLong, retry, signal } = useImages(frames, format, guide && frameLimit)
  const dimensions = { width: albumWidth, height: layouts[format].height, unoptimized: true }
  const files = images?.map(({ file }) => file) ?? []
  const index = frames.findIndex((frame) => frame.id === active)
  const image = images?.[index]
  const selected = draft.find((frame) => frame.id === active)
  const canSave = (!!guide || confirmed) && !!image && !busy
  const formats = {
    album: ru ? 'Альбом 4∶5' : 'Album 4∶5',
    square: ru ? 'Квадрат 1∶1' : 'Square 1∶1',
    story: ru ? 'Истории 9∶16' : 'Stories 9∶16',
  }
  const titles: Partial<Record<FrameId, string>> = {
    cover: ru ? 'Обложка' : 'Cover',
    strength: ru ? 'Сильная сторона' : 'Strength',
    scene: ru ? 'Ситуация' : 'Situation',
    example: ru ? 'Мой пример' : 'My example',
    request: ru ? 'Просьба' : 'Request',
    question: ru ? 'Вопрос' : 'Question',
  }
  const titleOf = (frame: { id: FrameId; heading?: string }) => frame.heading ?? titles[frame.id]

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

  function toggleGraphic(graphics: DraftFrame[], enabled: boolean) {
    const ids = new Set(graphics.map(({ id }) => id))
    const next = draft.filter(({ id }) => !ids.has(id))
    if (enabled) {
      if (ids.has(active)) {
        const first = next.find((frame) => frame.included) ?? next[0]
        if (!first.included) { next[0] = { ...first, included: true } }
        setActive(first.id)
      }
    } else {
      next.push(...graphics)
      setActive(graphics[0].id)
    }
    change(next)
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
      ? 'Добавьте текст или уберите кадр «' + titleOf(blank) + '».'
      : 'Add text or remove “' + titleOf(blank) + '”.')
    : tooLong || error === 'length'
    ? (ru ? 'Текст не помещается. Сократите длинную фразу.' : 'Text does not fit. Shorten the longest phrase.')
    : error
    ? (ru ? 'Не удалось создать PNG. Ваши правки сохранены.' : 'Couldn’t create the PNGs. Your edits are safe.')
    : ''
  const saveActions = frames.length > 0 && (
    <div className="hz-row" aria-busy={busy}>
      {frames.length > 1 && (
        <button
          type="button"
          className="hz-button"
          disabled={!canSave}
          onClick={() => void send(false)}
        >
          <LuDownload aria-hidden />
          {guide
            ? (ru ? 'Скачать серию · ZIP' : 'Download series · ZIP')
            : ru
            ? 'Скачать все · ZIP'
            : 'Download all · ZIP'}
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
      <button ref={videoButton} type="button" className="hz-chip" disabled={!canSave} onClick={() => setVideo(true)}>
        <LuVideo aria-hidden />
        {ru ? 'Вертикальное видео' : 'Vertical video'}
      </button>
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
  )
  const scalesAdded = draft.some((frame) => frame.included && frame.graphic?.kind === 'scales')
  const triadsAdded = draft.some((frame) => frame.included && frame.id === 'triads')
  const controls = selected && (
    <div className="album-settings-body">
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
      {guide?.series === 'portrait' && (
        <div className="hz-row" role="group" aria-label={ru ? 'Графики портрета' : 'Profile graphics'}>
          {guide.graphics.scales.length > 0 && (
            <button
              type="button"
              className="hz-chip"
              aria-pressed={scalesAdded}
              onClick={() => toggleGraphic(guide.graphics.scales, scalesAdded)}
            >
              {ru ? 'Шкалы профиля' : 'Profile scales'}
            </button>
          )}
          {guide.graphics.triads
            ? (
              <button
                type="button"
                className="hz-chip"
                aria-pressed={triadsAdded}
                onClick={() => toggleGraphic([guide.graphics.triads!], triadsAdded)}
              >
                {ru ? 'Светлая и тёмная триады' : 'Light and dark triads'}
              </button>
            )
            : (
              <p className="hz-note">
                {ru
                  ? 'График триад доступен, когда открыты и измерены все шесть шкал.'
                  : 'All six triad scales must be visible and measured to add their chart.'}
              </p>
            )}
        </div>
      )}
      {!guide && (
        <p className="hz-note">
          {draft.some((frame) => frame.id === 'strength')
            ? (ru
              ? 'Это варианты фраз по выбранной черте. Оставьте то, что узнаёте в себе.'
              : 'These are suggestions based on your selected trait. Keep what feels true to you.')
            : (ru
              ? 'Здесь общие фразы без выводов по шкалам. Добавьте свой пример.'
              : 'These are general suggestions without trait interpretations. Add your own example.')}
        </p>
      )}
      {!selected.graphic && (
        <div>
          <div className="album-heading hz-row">
            <label htmlFor={textId}>{index + 1} / {frames.length} · {titleOf(selected)}</label>
            <span className="hz-note">{selected.text.length} / {frameLimit}</span>
          </div>
          <textarea
            id={textId}
            className="hz-field"
            value={selected.text}
            maxLength={guide ? undefined : frameLimit}
            rows={3}
            onChange={(event) =>
              change(draft.map((frame) => frame === selected ? { ...frame, text: event.target.value } : frame))}
          />
        </div>
      )}
      <div className="hz-row">
        <button
          type="button"
          className="hz-chip"
          aria-label={guide ? (ru ? 'Переместить раньше' : 'Move earlier') : ru ? 'Переместить влево' : 'Move left'}
          disabled={!index}
          onClick={() => change(moveFrame(draft, active, -1))}
        >
          <LuArrowLeft aria-hidden />
        </button>
        <button
          type="button"
          className="hz-chip"
          aria-label={guide ? (ru ? 'Переместить позже' : 'Move later') : ru ? 'Переместить вправо' : 'Move right'}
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
              {titleOf(frame)}
            </button>
          ))}
        </div>
      )}
    </div>
  )

  return (
    <>
      {!selected && (
        <p className="hz-note">
          {ru ? 'В инструкции пока нет общих тем для карточек.' : 'There are no shared topics for cards yet.'}
        </p>
      )}
      {!!frames.length && video && (
        <SocialVideo
          frames={frames}
          ru={ru}
          back={() => {
            setVideo(false)
            requestAnimationFrame(() => videoButton.current?.focus())
          }}
        />
      )}
      {selected && (
        <div className="album-layout" hidden={video}>
          <div className="album-preview">
            <div className="album-picture" data-format={format} aria-busy={!image && !problem}>
              {image
                ? (
                  <Image
                    {...dimensions}
                    src={image.url}
                    alt={albumFrameText(frames[index])}
                  />
                )
                : <p role="status">{problem || (ru ? 'Готовим PNG…' : 'Preparing PNGs…')}</p>}
            </div>
            {guide
              ? (
                <div className="hz-row album-preview-nav">
                  <button
                    type="button"
                    className="hz-chip"
                    aria-label={ru ? 'Предыдущий кадр' : 'Previous card'}
                    disabled={index < 1}
                    onClick={() => setActive(frames[index - 1].id)}
                  >
                    <LuArrowLeft aria-hidden />
                  </button>
                  <span>{index + 1} / {frames.length} · {titleOf(selected)}</span>
                  <button
                    type="button"
                    className="hz-chip"
                    aria-label={ru ? 'Следующий кадр' : 'Next card'}
                    disabled={index === frames.length - 1}
                    onClick={() => setActive(frames[index + 1].id)}
                  >
                    <LuArrowRight aria-hidden />
                  </button>
                </div>
              )
              : (
                <div className="album-strip" role="group" aria-label={ru ? 'Порядок кадров' : 'Frame order'}>
                  {frames.map((frame, i) => (
                    <button
                      key={frame.id}
                      type="button"
                      onClick={() => setActive(frame.id)}
                      aria-label={(i + 1) + ' · ' + titleOf(frame)}
                      aria-pressed={frame.id === active}
                    >
                      {images && <Image {...dimensions} src={images[i].url} alt="" />}
                      <span>{i + 1}</span>
                    </button>
                  ))}
                </div>
              )}
          </div>
          <fieldset className="album-controls" disabled={busy}>
            {guide && <GuideComposition frames={frames} active={active} choose={setActive} ru={ru} />}
            {!guide && controls}
            {problem && (
              <p className="hz-error" role="alert">
                {problem}{' '}
                {error === 'render' && (
                  <button type="button" className="hz-link" onClick={retry}>{ru ? 'Повторить' : 'Retry'}</button>
                )}
              </p>
            )}
            {!guide && (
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
            )}
            {saveActions}
            {feedback && <p className="hz-note" role="status">{feedback}</p>}
            {guide && (
              <details className="album-settings">
                <summary>{ru ? 'Настроить' : 'Customize'}</summary>
                {controls}
              </details>
            )}
          </fieldset>
        </div>
      )}
    </>
  )
}

export function SocialAlbum({ chapters, locale, audience = 'self', code, graphicAxes }: Props) {
  const ru = locale === 'ru'
  const [series, setSeries] = useState<GuideSeries>('identity')
  const [videoEdition, setVideoEdition] = useState<string>()
  const guide = useMemo(() =>
    chapters && ({
      drafts: buildGuideAlbums(chapters, locale, audience),
      graphics: guideAlbumGraphics(chapters, locale, graphicAxes),
      edition: JSON.stringify([locale, audience, chapters, graphicAxes]),
    }), [chapters, locale, audience, graphicAxes])
  // Смена редакции размонтирует прежнее превью и отменяет незавершённый экспорт.
  const edition = guide ? JSON.stringify([guide.edition, series]) : JSON.stringify([locale, code])
  return (
    <Dialog.Root
      lazyMount
      size="xl"
      scrollBehavior="outside"
      onOpenChange={({ open }) => {
        if (!open) { setVideoEdition(undefined) }
      }}
    >
      <Dialog.Trigger className="hz-chip" data-print-hide="" data-album-open="">
        <LuShare2 aria-hidden />
        {ru ? 'Поделиться карточками' : 'Share cards'}
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content data-horizon="auto" className="social-album" data-print-hide="">
            <div className="album-heading hz-row">
              <Dialog.Title asChild>
                <h2 className="hz-chapter">
                  {guide ? (ru ? 'Карточки инструкции' : 'Guide cards') : ru ? 'Вот такой я' : 'This is me'}
                </h2>
              </Dialog.Title>
              <Dialog.CloseTrigger className="hz-chip" aria-label={ru ? 'Закрыть' : 'Close'}>
                <LuX aria-hidden />
              </Dialog.CloseTrigger>
            </div>
            <Dialog.Description className="hz-note">
              {ru
                ? 'В файлы попадут только выбранные кадры. Доступ к профилю останется закрытым.'
                : 'Your files include the selected cards. Your profile stays private.'}
            </Dialog.Description>
            {guide && (
              <div className="hz-row album-series" role="group" aria-label={ru ? 'Серии карточек' : 'Card series'}>
                {GUIDE_SERIES.map((choice) => (
                  <button
                    type="button"
                    className="hz-chip"
                    aria-pressed={choice === series}
                    onClick={() => {
                      setSeries(choice)
                      setVideoEdition(undefined)
                    }}
                    key={choice}
                  >
                    {GUIDE_SERIES_NAMES[ru ? 'ru' : 'en'][choice]}
                  </button>
                ))}
              </div>
            )}
            <AlbumEditor
              key={edition}
              code={code}
              locale={locale}
              guide={guide && { initial: guide.drafts[series], series, graphics: guide.graphics }}
              video={videoEdition === edition}
              setVideo={(open) => setVideoEdition(open ? edition : undefined)}
            />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
