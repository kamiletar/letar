'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { LuArrowDown, LuArrowUp, LuChevronRight, LuRadar } from 'react-icons/lu'
import { getCharacterReading } from '../_data/character-readings'
import { getScaleName, type PersonalityTypeCode } from '../_data/personality-types'
import { getTraitChapter } from '../_data/trait-chapters'
import {
  canInterpretProfileScale,
  canPreviewScale,
  CHARACTER_CODES,
  formatProfilePercent,
  getProfileDefinitionKey,
  getProfileScale,
  isPreliminaryScale,
} from '../_lib/profile-sections'
import { getScaleLevel } from '../_lib/scoring-core'
import { getTraitReading, traitName } from '../_lib/synthesis-traits'
import { TraitExploration } from './character-journey'
import { CopyChoice } from './copy-choice'
import { AddPhrase, BeckReading, RolePages } from './portrait-book'
import { PracticeBookmarkButton } from './practice-bookmark'
import type { TraitReviewProps } from './trait-review'
import './synthesis-traits.css'

type Props = Pick<TraitReviewProps, 'leaders' | 'confidence' | 'userId' | 'evidence' | 'charts'>
type SelectTrait = (code: PersonalityTypeCode) => void

function describeScale({ charts, confidence }: Props, code: PersonalityTypeCode, ru: boolean) {
  const scale = getProfileScale(code, charts.scores ?? {}, charts.relevantCounts, confidence)
  const label = charts.radar.data.find((row) => row.type === code)?.label
    ?? getScaleName(code, { audience: 'user' }, ru)
  return {
    ...scale,
    code,
    label: traitName(code, ru) ?? label,
    radarLabel: label,
    ready: canInterpretProfileScale(scale),
    preview: canPreviewScale(scale),
  }
}

export function SynthesisTraits(props: Props & { onTrait: SelectTrait }) {
  const { leaders, onTrait } = props
  const locale = useLocale()
  const ru = locale === 'ru'
  const t = useTranslations('profileSections')
  const summary = useTranslations('quiz.portionSummary')
  const [expanded, setExpanded] = useState(false)
  const extra = useRef<HTMLButtonElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const leading = leaders.map(({ code }) => describeScale(props, code, ru))
  // Даже 100% по одному ответу остаются после всех шкал с достаточным покрытием.
  const rest = CHARACTER_CODES.filter((code) => !leaders.some((leader) => leader.code === code))
    .map((code) => describeScale(props, code, ru))
    .sort((a, b) => Number(b.ready) - Number(a.ready) || (b.score ?? -1) - (a.score ?? -1))
  const rows = expanded ? [...leading, ...rest] : leading
  const tied = new Set(leaders.map(({ interval }) => interval.tieGroup)).size < leaders.length
  const measuredZero = rest.some((scale) => scale.preview && scale.score === 0)
  const collapse = leading.length === 3
    ? ru ? 'Свернуть до трёх' : 'Show top three'
    : ru
    ? 'Свернуть список'
    : 'Collapse list'
  const expand = ru ? `Показать все ${CHARACTER_CODES.length} черт` : `Show all ${CHARACTER_CODES.length} traits`
  useLayoutEffect(() => {
    if (expanded) { extra.current?.focus() }
  }, [expanded])

  return (
    <section className="synthesis-traits">
      <h2 className="hz-title">{t('character')}</h2>
      {tied && <p className="hz-note">{summary('close')}</p>}
      {!leading.length && <p className="hz-note">{measuredZero ? t('zeroCharacterScores') : t('noCharacterData')}</p>}
      {rows.map(({ code, score, answered, label, ready }, index) => {
        return (
          <button
            key={code}
            type="button"
            className="synthesis-trait"
            data-trait-code={code}
            ref={index === leading.length ? extra : undefined}
            onClick={() => onTrait(code)}
          >
            <span>
              {label}
              {!ready && score !== null && (
                <small className="hz-note">
                  {answered === null
                    ? t('answerCountsUnavailable')
                    : ru
                    ? `Предварительно · ${t('answered', { count: answered })}`
                    : `Preliminary · ${t('answered', { count: answered })}`}
                </small>
              )}
              {score !== null && (
                <span className="synthesis-trait-bar" aria-hidden>
                  <span style={{ width: score + '%' }} />
                </span>
              )}
            </span>
            <span className="hz-score">{score === null ? t('noData') : formatProfilePercent(score, locale)}</span>
            <LuChevronRight aria-hidden />
          </button>
        )
      })}
      <button
        type="button"
        className="hz-link"
        ref={toggle}
        aria-expanded={expanded}
        onClick={() => {
          if (expanded) { toggle.current?.focus() }
          setExpanded(!expanded)
        }}
      >
        {expanded ? collapse : expand}
        {expanded ? <LuArrowUp aria-hidden /> : <LuArrowDown aria-hidden />}
      </button>
    </section>
  )
}

type ChapterProps = Props & { code: PersonalityTypeCode; onRadar: SelectTrait }

export function SynthesisTraitChapter(props: ChapterProps) {
  const { code, onRadar } = props
  const locale = useLocale()
  const ru = locale === 'ru'
  const t = useTranslations('profileSections')
  const summary = useTranslations('quiz.portionSummary')
  const { score, answered, label, radarLabel, preview, confidence, ready } = describeScale(props, code, ru)
  const [showExample, setShowExample] = useState(false)
  const level = score === null ? null : getScaleLevel(score)
  const voluntary = !ready || level === 'minimal' || level === 'moderate'
  const chapter = preview && (!voluntary || showExample) ? getTraitChapter(code, ru ? 'ru' : 'en') : undefined
  const provisional = isPreliminaryScale({ answered, confidence })
  const note = answered === null
    ? t('answerCountsUnavailable')
    : score === null
    ? ru ? 'На радаре здесь разрыв.' : 'This axis has a gap on the radar.'
    : !preview
    ? t('answerCountsUnavailable')
    : provisional
    ? summary('few')
    : null
  return (
    <section className="synthesis-trait-chapter">
      <p className="hz-kicker">{ru ? 'Шкала' : 'Scale'} {code}</p>
      <h2 className="hz-chapter">{label}</h2>
      {label !== radarLabel && <p className="hz-note">{ru ? 'На радаре' : 'On the radar'} · {radarLabel}</p>}
      <div className="hz-row">
        <span className="hz-score hz-self">{score === null ? t('noData') : formatProfilePercent(score, locale)}</span>
        {answered !== null && <span className="hz-note">{t('answered', { count: answered })}</span>}
      </div>
      <p className="hz-copy">{t(getProfileDefinitionKey(code))}</p>
      {score !== null && <p className="hz-note">{summary('score')}</p>}
      {note && <p className="hz-note">{note}</p>}
      <button type="button" className="hz-chip" onClick={() => onRadar(code)}>
        <LuRadar aria-hidden /> {ru ? 'Показать на радаре' : 'Show on radar'}
      </button>
      {preview && voluntary && (
        <button
          className="hz-link"
          type="button"
          aria-expanded={showExample}
          onClick={() => setShowExample(!showExample)}
        >
          {ru ? 'Пример и книги об этой черте' : 'Example and books about this trait'}
        </button>
      )}
      {chapter && (
        <div className="chapter-example">
          {voluntary && (
            <p className="hz-note">
              {ru
                ? 'Это общий пример. По вашим ответам пока нельзя судить, насколько он вам подходит.'
                : 'This is a general example. Your answers alone cannot tell us whether it fits you.'}
            </p>
          )}
          <RolePages code={code} />
          <p className="hz-kicker">{ru ? 'Пример из жизни' : 'An everyday example'}</p>
          <h3 className="hz-title">{chapter.title}</h3>
          {chapter.paragraphs.map((line) => <p key={line} className="hz-copy">{line}</p>)}
          {chapter.quotes.map((phrase, index) => (
            <aside key={phrase} data-horizon="chapter">
              <p className="hz-kicker">
                {index === 0
                  ? ru ? 'Можно сказать так' : 'One way to say it'
                  : ru
                  ? 'Если после ссоры нужна пауза'
                  : 'If you need a break after an argument'}
              </p>
              <blockquote className="hz-quote">{phrase}</blockquote>
              <div className="hz-row">
                <CopyChoice value={phrase} />
                <AddPhrase text={phrase} topic={2} />
              </div>
            </aside>
          ))}
        </div>
      )}
      {preview && score !== null && <TraitReading key={code} {...props} score={score} />}
      {chapter && <ChapterReading chapter={chapter} code={code} />}
      <div className="hz-row">
        {chapter && <a className="hz-link" href="#guide-card">{ru ? 'Карточка для близких' : 'My card for others'}</a>}
        <a className="hz-link" href="#beyond-character">
          {ru ? 'Кроме характера' : 'Beyond character'} <LuChevronRight aria-hidden />
        </a>
        <a className="hz-link" href="#profile-summary" data-resume="">{ru ? 'Все черты' : 'All traits'}</a>
      </div>
    </section>
  )
}

function TraitReading({ code, leaders, userId, evidence, score }: ChapterProps & { score: number }) {
  const ru = useLocale() === 'ru'
  const lang = ru ? 'ru' : 'en'
  const [current, setCurrent] = useState(getScaleLevel(score) === 'minimal' && score > 0 ? 0 : -1)
  const id = useId()
  const reading = getTraitReading(code, score, lang)
  if (!reading) { return null }
  const { index, example } = reading
  const parts = index === null ? reading.parts : [
    getCharacterReading(code, lang)?.portrait,
    example.strength,
    example.trap,
    ru ? reading.practice.text : reading.practice.textEn,
  ]
  const headings = ru
    ? ['Как это проявляется', 'Когда помогает', 'Что учесть', 'Что попробовать']
    : ['How it can look', 'When it helps', 'What to watch for', 'What to try']
  const low = score === 0
    ? ru
      ? 'В этих ситуациях ваши ответы не добавили баллов по шкале. В других обстоятельствах выбор может измениться.'
      : 'Your answers earned no points on this scale in these situations. You might choose differently in another setting.'
    : ru
    ? 'В ответах мало признаков этой реакции. Сравните пример со своим опытом.'
    : 'Your answers show few signs of this reaction. See how the example fits your experience.'
  return (
    <div>
      {index === null && <p className="hz-note">{low}</p>}
      {headings.map((heading, i) => {
        const open = i === current
        const practice = i === headings.length - 1
        return (
          <div key={heading}>
            <h3>
              <button
                type="button"
                className="synthesis-trait-heading"
                aria-expanded={open}
                aria-controls={id + i}
                onClick={() => setCurrent(open ? -1 : i)}
              >
                {heading}
                <span aria-hidden>{open ? '−' : current >= 0 && i === current + 1 ? '↓' : '+'}</span>
              </button>
            </h3>
            <div
              id={id + i}
              className="synthesis-trait-body"
              hidden={!open}
              data-horizon={practice ? 'chapter' : undefined}
            >
              {open && (
                <>
                  <p className={practice ? 'hz-quote' : 'hz-copy'}>{parts[i]}</p>
                  {practice && index !== null && userId && (
                    <PracticeBookmarkButton userId={userId} code={code} index={index} />
                  )}
                  {practice && example && leaders.some((leader) => leader.code === code) && (
                    <TraitExploration trait={{ code, example }} evidence={evidence} />
                  )}
                </>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function ChapterReading(
  { chapter, code, triad = false }: {
    triad?: boolean
    chapter: {
      book: { title: string; url: string }
      note: string
      sources: { title: string; url: string; reason: string }[]
    }
    code?: PersonalityTypeCode
  },
) {
  const ru = useLocale() === 'ru'
  return (
    <section className="chapter-reading">
      <h3 className="hz-title">{ru ? 'Что почитать' : 'Further reading'}</h3>
      <div>
        <a href={chapter.book.url} target="_blank" rel="noopener noreferrer">
          {chapter.book.title} <span aria-hidden>↗</span>
        </a>
        <p className="hz-copy">{chapter.note}</p>
      </div>
      <details>
        <summary>
          {triad
            ? (ru ? 'Исследования и границы выводов' : 'Research and limitations')
            : ru
            ? 'Клинический термин и исследования'
            : 'Clinical terminology and research'}
        </summary>
        <p className="hz-note">
          {triad
            ? (ru
              ? 'Шкалы Архетеста отличаются от исследовательских опросников. Групповые закономерности не предсказывают отдельный поступок.'
              : 'Archetest uses different items from these research measures. Group patterns cannot predict individual actions.')
            : ru
            ? 'Эти материалы объясняют термины из психологии и психиатрии. Совпадение с примером из вашей жизни не означает, что у вас есть расстройство.'
            : 'These sources explain terms used in psychology and psychiatry. Recognising an experience does not mean you have a disorder.'}
        </p>
        <ul>
          {chapter.sources.map(({ title, url, reason }) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                {title} <span aria-hidden>↗</span>
              </a>
              <p className="hz-copy">{reason}</p>
            </li>
          ))}
          {code && <BeckReading code={code} />}
        </ul>
      </details>
    </section>
  )
}
