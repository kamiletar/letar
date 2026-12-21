'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { LuArrowDown, LuArrowUp, LuChevronRight, LuRadar } from 'react-icons/lu'
import { getCharacterReading } from '../_data/character-readings'
import { getScaleName, type PersonalityTypeCode } from '../_data/personality-types'
import {
  canInterpretProfileScale,
  CHARACTER_CODES,
  formatProfilePercent,
  getProfileDefinitionKey,
  getProfileScale,
} from '../_lib/profile-sections'
import { confidenceFromCount } from '../_lib/scoring-core'
import { getTraitReading, traitName } from '../_lib/synthesis-traits'
import { TraitExploration } from './character-journey'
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
  const measuredZero = rest.some((scale) => scale.ready && scale.score === 0)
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
                    ? `Пока мало ответов · ${answered}`
                    : `Too few answers · ${answered}`}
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
  const { score, answered, label, radarLabel, ready, confidence } = describeScale(props, code, ru)
  const provisional = confidence === 'low' || (answered !== null && confidenceFromCount(answered) === 'low')
  const note = answered === null
    ? t('answerCountsUnavailable')
    : score === null
    ? ru ? 'На радаре здесь разрыв.' : 'This axis has a gap on the radar.'
    : !ready
    ? ru ? 'Пока мало ответов для разбора этой черты.' : 'Too few answers to interpret this trait yet.'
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
      {ready && score !== null && <TraitReading key={code} {...props} score={score} />}
    </section>
  )
}

function TraitReading({ code, leaders, userId, evidence, score }: ChapterProps & { score: number }) {
  const ru = useLocale() === 'ru'
  const lang = ru ? 'ru' : 'en'
  const [current, setCurrent] = useState(0)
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
