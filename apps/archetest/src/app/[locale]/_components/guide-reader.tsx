'use client'

import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { useEffect, useRef, useState } from 'react'
import { formatArchetypeName, getPersonalityType, type PersonalityTypeCode } from '../_data/personality-types'
import { composeGuide, type GuideChapter, guideGraphicAxes } from '../_lib/guide-book'
import { GUIDE_TEXT_LIMIT, type GuideAudience, guideSnapshot } from '../_lib/guide-edits'
import type { GuideForecast } from '../_lib/guide-forecast'
import { buildGuideProfile, type GuideProfileInput } from '../_lib/guide-profile'
import { SCENE_COPY } from '../_lib/guide-scenes-copy'
import { formatProfilePercent } from '../_lib/profile-sections'
import { GuideRevisionControls, useGuideEdits } from './guide-edits'
import { CoverageSummary, formatGuideTiming, useGuideForecast } from './guide-progress'
import { printGuidePreview } from './instruction-print'
import { SocialAlbum } from './social-album'
import './guide-reader.css'

interface Props {
  lang: Locale
  owner: string | null
  input: GuideProfileInput
  standalone?: boolean
  forecast?: GuideForecast | null
  onAxis?: (code: PersonalityTypeCode) => void
}

export function GuideReader(props: Props) {
  return <Reader key={JSON.stringify([props.owner, props.input.source, props.lang])} {...props} />
}

function Reader({ lang, owner, input, standalone, forecast, onAxis }: Props) {
  const ru = lang === 'ru'
  const [audience, choose] = useState<GuideAudience>('self')
  const edits = useGuideEdits({ lang, owner, source: input.source, audience })
  const ownForecast = useGuideForecast(standalone ? owner : null)
  const estimate = forecast ?? ownForecast
  if (edits.locked) {
    return (
      <p role="status">
        {ru ? 'Аккаунт изменился. Откройте инструкцию заново.' : 'Your account changed. Open your guide again.'}
      </p>
    )
  }
  const profile = buildGuideProfile({ ...input, authorWords: edits.authorWords })
  const book = composeGuide(profile, lang, audience, edits.hidden)
  const title = ru ? 'Инструкция ко мне' : 'A guide to me'
  const Heading = standalone ? 'h1' : 'h2'
  const full = input.source === 'cumulative'
  const source = full ? (ru ? 'Весь профиль' : 'Full profile') : (ru ? 'Эта порция' : 'This round')
  const canEdit = edits.ready && !edits.loading
  const show = edits.ready
  const base = ru ? 'Черновик виден только вам.' : 'This draft is private.'
  const selector = ru
    ? { self: 'Для себя', close: 'Для близкого', work: 'Для коллеги' }
    : { self: 'For me', close: 'For someone close', work: 'For a colleague' }
  const chapters = book.chapters
  const graphicAxes = guideGraphicAxes(profile, edits.hidden, chapters)
  const lines = guideSnapshot(chapters, audience, edits.hidden).flatMap((ch) => ch.lines)
  return (
    <section className="guide-reader" data-horizon="auto" data-print-hide="" aria-labelledby="guide-heading">
      <header>
        <div className="hz-row">
          <p className="hz-kicker">{source}</p>
          {!full && owner && (
            <Link href="/guide" className="hz-link" prefetch={false}>
              {ru ? 'Читать по всему профилю' : 'Read the full profile guide'}
            </Link>
          )}
          {standalone && (
            <Link
              href={full ? '/profile#quiz-result-radar' : '/test#quiz-result-radar'}
              className="hz-link"
              prefetch={false}
            >
              {ru ? 'К графикам' : 'View charts'}
            </Link>
          )}
        </div>
        <Heading id="guide-heading" className="hz-chapter">{title}</Heading>
        <p className="hz-note">
          {base} {!owner
            ? (ru
              ? 'Гостевые правки сохраняются в этой вкладке до входа.'
              : 'Guest edits stay in this tab until sign-in.')
            : ru
            ? 'Смена адресата ничего не отправляет.'
            : 'Switching audiences sends nothing.'}
        </p>
        <div className="hz-row" role="group" aria-label={ru ? 'Кому адресован текст' : 'Audience'}>
          {(['self', 'close', 'work'] as const).map((key) => (
            <button
              type="button"
              className="hz-chip"
              key={key}
              aria-pressed={audience === key}
              disabled={edits.loading}
              onClick={() => choose(key)}
            >
              {selector[key]}
            </button>
          ))}
        </div>
      </header>
      {!show && !edits.state.error && <p role="status">{ru ? 'Открываем вашу редакцию…' : 'Opening your edition…'}</p>}
      {show && (
        <div key={audience} className="guide-body">
          {book.emptyReason && <p>{book.emptyReason}</p>}
          {book.summary && (
            <div className="guide-intro">
              <p className="hz-kicker">{ru ? 'Коротко' : 'In brief'}</p>
              <p className="hz-quote">{book.summary}</p>
            </div>
          )}
          {!!chapters.length && (
            <div className="hz-row">
              <a className="hz-button" href="#guide-chapters">{ru ? 'Читать подробнее' : 'Read in full'}</a>
              {canEdit && chapters.some((ch) =>
                ch.codes.length && ch.id !== 'period' && ch.id !== 'relationship' && !ch.authorText
              )
                && (
                  <SocialAlbum
                    key={JSON.stringify([audience, lines, graphicAxes])}
                    graphicAxes={graphicAxes}
                    locale={lang}
                    chapters={chapters}
                    audience={audience}
                  />
                )}
            </div>
          )}
          <div id="guide-chapters" tabIndex={-1}>
            {chapters.map((chapter) => (
              <Chapter key={chapter.id} {...{ chapter, lang, edits, estimate, onAxis, canEdit }} />
            ))}
          </div>
          {edits.hidden.map((id) => (
            <button
              type="button"
              className="hz-link"
              key={id}
              disabled={!canEdit}
              onClick={() => edits.restore(id)}
            >
              {ru ? 'Вернуть тему' : 'Restore topic'} · {SCENE_COPY[lang][id].title}
            </button>
          ))}
          {canEdit && !!lines.length && <GuideExport key={JSON.stringify(lines)} lines={lines} ru={ru} />}
          {standalone && audience === 'self' && <CoverageSummary forecast={estimate} lang={lang} />}
        </div>
      )}
      <GuideRevisionControls edits={edits} chapters={chapters} />
    </section>
  )
}

function Chapter(
  { chapter: ch, lang, edits, estimate, onAxis, canEdit }: {
    chapter: GuideChapter
    lang: Locale
    edits: ReturnType<typeof useGuideEdits>
    estimate?: GuideForecast | null
    onAxis?: Props['onAxis']
    canEdit: boolean
  },
) {
  const ru = lang === 'ru'
  const [draft, edit] = useState<string>()
  const goal = estimate?.topics[ch.id]
  const range = goal?.range
  const input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (draft !== undefined) { input.current?.focus() }
  }, [draft])
  return (
    <article data-guide-chapter={ch.id}>
      <h3 className="hz-title">{ch.title}</h3>
      {ch.authorText
        ? (
          <>
            <strong>{ru ? 'Мои слова' : 'My words'}</strong>
            <p>{ch.authorText}</p>
          </>
        )
        : (
          <>
            <p className="hz-note">
              {ch.tentative
                ? ru ? 'Предварительное объяснение' : 'Tentative explanation'
                : ru
                ? 'Возможное объяснение'
                : 'Possible explanation'}
            </p>
            <p>{ch.observation}</p>
            <div className="guide-balance">
              <div>
                <strong>{ru ? 'Что помогает' : 'What helps'}</strong>
                <p>{ch.strength}</p>
              </div>
              <div>
                <strong>{ru ? 'Где бывает трудно' : 'What can be hard'}</strong>
                <p>{ch.risk}</p>
              </div>
            </div>
            <p>{ch.action}</p>
            <blockquote>
              <strong>{ru ? 'Моя просьба' : 'My request'}</strong>
              <p>{ch.request}</p>
              <strong>{ru ? 'Как можно ответить' : 'One possible reply'}</strong>
              <p>{ch.reply}</p>
            </blockquote>
          </>
        )}
      {!!ch.basis.length && !ch.authorText && (
        <details className="guide-reasons">
          <summary>{ru ? 'Почему так?' : 'Why this suggestion?'}</summary>
          <p className="hz-note">
            {ru
              ? 'По ответам. Один вопрос может влиять сразу на несколько шкал.'
              : 'Based on your answers. One item may contribute to several scales.'}
          </p>
          {ch.basis.map(({ code, fact }) => {
            const type = getPersonalityType(code)
            if (!type || !fact || fact.score === null) { return null }
            const name = formatArchetypeName(type, ru)
            return (
              <p key={code}>
                {onAxis
                  ? (
                    <a
                      href="#quiz-result-radar"
                      className="hz-link"
                      onClick={() => onAxis(code)}
                    >
                      {name}
                    </a>
                  )
                  : name} · {formatProfilePercent(fact.score, lang)} · {ru ? 'ответов' : 'answers'} {fact.answered}
                {fact.total !== null && (ru ? ' из ' : ' of ')}
                {fact.total}
              </p>
            )
          })}
          {goal && estimate && goal.codes.map((code) => {
            const axis = estimate.axes[code]
            const type = getPersonalityType(code)
            if (!type || !axis?.missing) { return null }
            return (
              <p key={'need-' + code} className="hz-note">
                {formatArchetypeName(type, ru)} · {axis.answered} / {axis.total} · {axis.status === 'unreachable'
                  ? (ru ? 'Недостаточно оставшихся вопросов' : 'Not enough items left')
                  : (ru
                    ? 'до следующего пояснения не хватает ответов — '
                    : 'answers needed for the next explanation — ') + axis.missing}
              </p>
            )
          })}
          {range && (
            <p>
              {formatGuideTiming(range, lang)}
              {ru
                ? ' без пропусков до уточнения темы. Формулировка зависит от ответов.'
                : ' without skips to refine this topic. Wording depends on your answers.'}
            </p>
          )}
        </details>
      )}
      {canEdit && (draft === undefined
        ? (
          <div className="hz-row">
            <button type="button" className="hz-link" onClick={() => edit(ch.authorText ?? ch.observation)}>
              {ru ? 'Написать по-своему' : 'Use my own words'}
            </button>
            {ch.authorText && (
              <button type="button" className="hz-link" onClick={() => edits.setText(ch.id, '')}>
                {ru ? 'Вернуть подсказку' : 'Reset suggestion'}
              </button>
            )}
            <button type="button" className="hz-link" onClick={() => edits.hide(ch.id)}>
              {ru ? 'Скрыть тему' : 'Hide topic'}
            </button>
          </div>
        )
        : (
          <>
            <label>
              {ru ? 'Ваш текст заменит эту главу' : 'Your wording will replace this chapter'}
              <textarea
                className="hz-field"
                ref={input}
                value={draft}
                rows={5}
                maxLength={GUIDE_TEXT_LIMIT}
                onChange={(e) => edit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') { edit(undefined) }
                }}
              />
            </label>
            <div className="hz-row">
              <button
                type="button"
                className="hz-button"
                disabled={!draft.trim()}
                onClick={() => {
                  edits.setText(ch.id, draft.trim())
                  edit(undefined)
                }}
              >
                {ru ? 'Применить' : 'Apply'}
              </button>
              <button type="button" className="hz-link" onClick={() => edit(undefined)}>
                {ru ? 'Отмена' : 'Cancel'}
              </button>
            </div>
          </>
        ))}
    </article>
  )
}

function GuideExport({ lines, ru }: { lines: string[]; ru: boolean }) {
  const [note, setNote] = useState('')
  const job = useRef<AbortController | null>(null)
  useEffect(() => () => job.current?.abort(), [])
  const failure = ru
    ? 'Не удалось сохранить. Выделите текст в предпросмотре.'
    : 'Could not save. Select the preview text to copy it.'
  return (
    <details className="guide-export">
      <summary>{ru ? 'Сохранить текст или PDF' : 'Save text or PDF'}</summary>
      <p className="hz-note">
        {ru ? 'В файл и буфер обмена попадёт только этот текст.' : 'Only this text goes to the file or clipboard.'}
      </p>
      <div className="hz-panel">{lines.join('\n\n')}</div>
      <div className="hz-row">
        <button
          type="button"
          className="hz-button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(lines.join('\n\n'))
              setNote(ru ? 'Текст скопирован' : 'Copied')
            } catch {
              setNote(failure)
            }
          }}
        >
          {ru ? 'Скопировать текст' : 'Copy text'}
        </button>
        <button
          type="button"
          className="hz-chip"
          onClick={() => {
            try {
              job.current = printGuidePreview(lines)
            } catch {
              setNote(failure)
            }
          }}
        >
          {ru ? 'Печать / PDF' : 'Print / PDF'}
        </button>
      </div>
      <p role="status">{note}</p>
    </details>
  )
}
