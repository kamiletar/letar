'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import { LuArrowRight, LuChevronRight } from 'react-icons/lu'
import { getPersonalityType, type PersonalityTypeCode } from '../_data/personality-types'
import { getPairQuestion, getTraitPair } from '../_data/trait-pairs'
import { topics } from '../_lib/experience-topics'
import {
  canPreviewScale,
  CHARACTER_CODES,
  formatProfilePercent,
  getProfileDefinitionKey,
  getProfileScale,
  isPreliminaryScale,
  RESULT_SECTIONS,
} from '../_lib/profile-sections'
import { getScaleLevel } from '../_lib/scoring-core'
import { traitName } from '../_lib/synthesis-traits'
import type { TraitReviewProps } from './trait-review'
import './character-portrait.css'

type Scores = Pick<TraitReviewProps, 'charts' | 'confidence'>
type Props = Scores & Pick<TraitReviewProps, 'leaders'> & { onTrait: (code: PersonalityTypeCode) => void }

function axis(code: PersonalityTypeCode, props: Scores, ru: boolean) {
  const { charts, confidence } = props
  const trait = getPersonalityType(code)
  const scale = getProfileScale(code, charts.scores ?? {}, charts.relevantCounts, confidence)
  return {
    code,
    ...scale,
    preview: canPreviewScale(scale),
    tentative: isPreliminaryScale(scale),
    name: traitName(code, ru),
    image: ru ? trait.archetype : trait.archetypeEn,
    brief: ru ? trait.whenHigh : trait.whenHighEn,
    description: ru ? trait.description : trait.descriptionEn,
  }
}

// Тот же порядок лучей и диапазон 0–100, что в разделе «Характер» полного радара.
// Отдельные отрезки оставляют разрыв у пропуска, включая стык последнего луча с первым.
function polar(index: number, radius: number) {
  const angle = 2 * Math.PI * index / CHARACTER_CODES.length
  return { x: 210 + radius * Math.sin(angle), y: 170 - radius * Math.cos(angle) }
}

type Axis = ReturnType<typeof axis>
function Shape({ rows, selected }: { rows: Axis[]; selected: PersonalityTypeCode | undefined }) {
  const points = rows.map(({ score }, i) => score === null ? null : polar(i, score * 1.13))
  return (
    <svg viewBox="0 0 420 340" aria-hidden="true">
      <g fill="none" stroke="var(--hz-outline)" strokeOpacity=".55">
        {[0.25, 0.5, 0.75, 1].map((radius) => <circle key={radius} cx="210" cy="170" r={113 * radius} />)}
        {rows.map(({ code }, i) => {
          const { x, y } = polar(i, 113)
          return (
            <line
              key={code}
              x1="210"
              y1="170"
              x2={x}
              y2={y}
              stroke={code === selected ? 'var(--hz-action)' : undefined}
            />
          )
        })}
      </g>
      {points.map((point, i) => {
        const next = points[(i + 1) % points.length]
        if (!point || !next) { return null }
        return (
          <g key={rows[i].code}>
            <path d={`M210 170L${point.x} ${point.y}L${next.x} ${next.y}Z`} fill="var(--hz-self)" fillOpacity=".14" />
            <line x1={point.x} y1={point.y} x2={next.x} y2={next.y} stroke="var(--hz-self)" strokeWidth="2.5" />
          </g>
        )
      })}
      {points.map((point, i) =>
        point && (
          <circle
            key={rows[i].code}
            data-character-point={rows[i].code}
            cx={point.x}
            cy={point.y}
            r="4"
            fill={rows[i].tentative ? 'var(--hz-page)' : 'var(--hz-self)'}
            stroke="var(--hz-self)"
            strokeWidth="2"
          />
        )
      )}
      {points.map((point, i) =>
        point && rows[i].code === selected && (
          <circle
            key={selected}
            cx={point.x}
            cy={point.y}
            r="9"
            fill="none"
            stroke="var(--hz-action)"
            strokeWidth="2.5"
          />
        )
      )}
    </svg>
  )
}

function canHighlight(row: Axis) {
  if (!row.preview || row.tentative || row.score === null) { return false }
  const level = getScaleLevel(row.score)
  return level === 'significant' || level === 'high' || level === 'extreme'
}

export function CharacterPortrait(props: Props) {
  const lang = useLocale() === 'ru' ? 'ru' : 'en'
  const ru = lang === 'ru'
  const t = useTranslations('profileSections')
  const summary = useTranslations('quiz.portionSummary')
  const [chosen, setChosen] = useState<PersonalityTypeCode>()
  const preview = useRef<HTMLElement>(null)
  const plot = useRef<HTMLDivElement>(null)
  const rows = CHARACTER_CODES.map((code) => axis(code, props, ru))
  const find = (code?: PersonalityTypeCode) => rows.find((row) => row.code === code)
  const current = find(chosen) ?? find(props.leaders[0]?.code) ?? rows.find((row) => row.score !== null)
  const [partner, setPartner] = useState<string>()
  const options = current && canHighlight(current)
    ? rows.filter((row) => row.code !== current.code && canHighlight(row)).sort((a, b) => b.score! - a.score!)
    : []
  const second = options.find((row) => row.code === partner) ?? options[0]
  const pair = second && current && getTraitPair(current.code, second.code, lang)
  function reading(row: Axis) {
    if (!row.preview) { return t(getProfileDefinitionKey(row.code)) }
    if (row.score === 0) {
      return ru
        ? 'В этой части теста выбранные ответы не добавили баллов по шкале. В других ситуациях ваш выбор может измениться.'
        : 'The answers you chose in this part of the test added no points to this scale. You might choose differently in another situation.'
    }
    return canHighlight(row) ? row.brief : row.description
  }
  function stats(row: Axis) {
    if (row.score === null) { return t('noData') }
    const count = row.answered === null ? t('answerCountsUnavailable') : t('answered', { count: row.answered })
    return formatProfilePercent(row.score, lang) + ' · ' + count
  }
  return (
    <section className="character-portrait">
      <figure>
        <div className="character-heading">
          <h2 className="hz-title">{ru ? 'Ваш характер' : 'Your character'}</h2>
          <a className="hz-link" href="#quiz-result-radar">{ru ? 'К графикам' : 'View charts'}</a>
        </div>
        <div className="character-plot" ref={plot} role="group" aria-label={ru ? 'Радар характера' : 'Character radar'}>
          <Shape rows={rows} selected={current?.code} />
          {rows.map((row, i) => {
            const { x, y } = polar(i, 147)
            return (
              <button
                type="button"
                key={row.code}
                style={{ left: x / 4.2 + '%', top: y / 3.4 + '%' }}
                aria-label={[row.image, row.code, row.name, stats(row)].join(' · ')}
                aria-pressed={row === current}
                aria-controls="character-preview"
                data-empty={row.score === null || undefined}
                onClick={() => {
                  setChosen(row.code)
                  setPartner(undefined)
                  if (window.matchMedia?.('(max-width: 51.99rem)').matches) {
                    preview.current?.focus({ preventScroll: true })
                    preview.current?.scrollIntoView?.({ block: 'start' })
                  }
                }}
              >
                <span className="character-image">{row.image}</span>
                <span className="character-code">{row.code}</span>
              </button>
            )
          })}
        </div>
        <figcaption className="hz-note">
          {ru
            ? 'Выберите черту. Чем дальше точка от центра, тем заметнее она в ответах. Разрыв означает, что данных нет. Полый кружок — предварительный балл.'
            : 'Choose a trait. A point further out means a stronger signal in your answers. A gap means no data. A hollow dot marks a preliminary score.'}
        </figcaption>
      </figure>
      <article id="character-preview" ref={preview} tabIndex={-1} aria-live="polite" aria-atomic="true">
        {current
          ? (
            <>
              <p className="hz-kicker">{current.image}</p>
              <h3 className="hz-chapter">{current.name}</h3>
              <p className="hz-note">{stats(current)}</p>
              {current.preview && current.tentative && <p className="hz-note">{summary('few')}</p>}
              <p className="hz-copy">{reading(current)}</p>
              {pair && second && (
                <aside className="character-pair">
                  <p className="hz-kicker">{ru ? 'Сочетание ролей · Мультикласс' : 'Combined roles · Multiclass'}</p>
                  <h4>{current.image}{ru ? ' и ' : ' and '}{second.image}</h4>
                  <p className="hz-note">
                    {ru
                      ? 'Возможное сочетание · один ответ может влиять на обе шкалы'
                      : 'A possible combination · one answer can count towards both scores'}
                  </p>
                  <p>{ru ? 'Знакома ли вам такая ситуация?' : 'Does this sound familiar?'} {pair[0]} {pair[1]}</p>
                  <details key={current.code + second.code} className="book-fold">
                    <summary>{ru ? 'Как отличить одно от другого?' : 'How can I tell them apart?'}</summary>
                    <p data-pair-question="">{getPairQuestion(current.code, second.code, lang)}</p>
                    <p className="hz-note">{ru ? 'Можно попробовать' : 'Something to try'}</p>
                    <p>{pair[2]}</p>
                  </details>
                  {options.length > 1 && (
                    <label className="book-partner">
                      {ru ? 'Вторая роль' : 'Second role'}
                      <select
                        className="hz-field"
                        value={second.code}
                        onChange={(event) => setPartner(event.target.value)}
                      >
                        {options.map((row) => (
                          <option key={row.code} value={row.code}>{row.image} · {row.name}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  <p className="hz-note">
                    {current.name} · {stats(current)}
                    <br />
                    {second.name} · {stats(second)}
                  </p>
                </aside>
              )}
            </>
          )
          : <p>{t('noCharacterData')}</p>}
        <p className="hz-note">
          {ru
            ? 'У каждого своё сочетание черт. Вы можете узнать себя в нескольких историях. По результату теста нельзя поставить или исключить диагноз.'
            : 'Everyone has their own mix of traits. Several stories might feel familiar. This test cannot diagnose or rule out a condition.'}
        </p>
        <div className="hz-row">
          {current?.preview && (
            <button type="button" className="hz-button" onClick={() => props.onTrait(current.code)}>
              {ru ? 'Разобрать черту' : 'Explore trait'} <LuArrowRight aria-hidden />
            </button>
          )}
          <a className="hz-link" href="#beyond-character">{ru ? 'Кроме характера' : 'Beyond character'}</a>
          <button
            type="button"
            className="hz-link character-return"
            onClick={() => {
              plot.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true })
              plot.current?.scrollIntoView?.({ block: 'center' })
            }}
          >
            {ru ? 'К радару' : 'Back to radar'}
          </button>
        </div>
      </article>
      <details className="character-roles">
        <summary>{ru ? 'Почему у меня несколько образов?' : 'Why do I have several archetypes?'}</summary>
        <p className="hz-copy">
          {ru
            ? 'Черты можно представить как классы персонажей в ролевой игре. Ни один класс не лучше других. Кто-то первым заводит разговор, кто-то замечает риск, а кто-то составляет маршрут. Все три роли могут пригодиться за один вечер. И все три можете взять на себя вы.'
            : 'Think of traits as classes in a role-playing game. No class is better than another. One person starts a conversation, another spots a risk, and a third plans the route. You might need all three roles in one evening. You can play all three yourself.'}
        </p>
      </details>
    </section>
  )
}

const questions = {
  neurodivergence: [
    'Как я удерживаю внимание и что замечаю в общении?',
    'How do I focus and what do I notice in conversation?',
  ],
  other: ['Как я понимаю чувства и переживаю близость?', 'How do I make sense of feelings and closeness?'],
  everyday: [
    'Как я реагирую на нагрузку, чужие эмоции и увлечения?',
    'How do I respond to strain, other people’s feelings and my interests?',
  ],
  states: ['Как меняются настроение и энергия?', 'How do my mood and energy change?'],
  triads: ['Что я учитываю во взаимодействии с другими?', 'What do I consider when dealing with others?'],
} as const

export function BeyondCharacter(props: Scores) {
  const lang = useLocale() === 'ru' ? 'ru' : 'en'
  const ru = lang === 'ru'
  const t = useTranslations('profileSections')
  return (
    <section id="beyond-character" tabIndex={-1}>
      <h2 className="hz-title">{ru ? 'Кроме характера' : 'Beyond character'}</h2>
      <p className="hz-copy">
        {ru
          ? 'На встрече можно замолчать по разным причинам. Хочется тишины, трудно уследить за разговором или пока не удаётся подобрать слова? Другие шкалы помогают рассмотреть эти вопросы отдельно.'
          : 'A pause in conversation can mean many things. Do you want quiet, find it hard to keep up or need time to find the words? Other scales let you look at these questions separately.'}
      </p>
      <nav
        aria-label={ru
          ? 'Главы о внимании, настроении, отношениях и других темах'
          : 'Chapters on attention, mood, relationships and more'}
        data-print-hide=""
      >
        <p className="hz-note">
          {ru
            ? 'Эти главы доступны всем. Выберите, что вам интересно. Список не зависит от баллов.'
            : 'These chapters are open to everyone, regardless of scores. Choose what interests you.'}
        </p>
        {topics.map((topic) => (
          <a key={topic.id} href={'#reading-' + topic.id} className="synthesis-row">
            <span>
              {topic[lang][1]}
              <small className="hz-note">{topic[lang][0]}</small>
            </span>
            <LuChevronRight aria-hidden />
          </a>
        ))}
      </nav>
      {RESULT_SECTIONS.map(({ title, codes }) => {
        if (title === 'character') { return null }
        const available = codes.map((code) => {
          const scale = getProfileScale(code, props.charts.scores ?? {}, props.charts.relevantCounts, props.confidence)
          return { ...scale, code, preview: canPreviewScale(scale), tentative: isPreliminaryScale(scale) }
        }).filter((item) => item.preview)
        if (!available.length) { return null }
        return (
          <details key={title}>
            <summary>{questions[title][ru ? 0 : 1]}</summary>
            <p className="hz-note">{t(title)}</p>
            {available.map((row) => (
              <a key={row.code} href={'#axis-' + row.code} className="synthesis-row">
                <span>
                  {t(getProfileDefinitionKey(row.code))}
                  <small className="hz-note">
                    {row.code} · {formatProfilePercent(row.score!, lang)} · {t('answered', { count: row.answered! })}
                    {row.tentative && (ru ? ' · предварительно' : ' · preliminary')}
                  </small>
                </span>
                <LuChevronRight aria-hidden />
              </a>
            ))}
          </details>
        )
      })}
      <a className="hz-link" href="#quiz-result-radar">
        {ru ? 'Все шкалы и триады' : 'All scales and triads'} <LuArrowRight aria-hidden />
      </a>
    </section>
  )
}
