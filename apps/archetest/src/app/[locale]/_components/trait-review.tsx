'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { LuArrowDown, LuArrowRight, LuMoon, LuRadar, LuSun } from 'react-icons/lu'
import { getCharacterReading } from '../_data/character-readings'
import { getGrowthPractices } from '../_data/growth-practices'
import {
  formatArchetypeName,
  getPersonalityType,
  type PersonalityTypeCode,
  type ScaleCode,
} from '../_data/personality-types'
import { QUESTION_BANK_VERSION } from '../_data/question-bank-version'
import type { Evidence } from '../_lib/answer-evidence'
import type { GuideForecast } from '../_lib/guide-forecast'
import { buildInstructionDraft } from '../_lib/instruction-draft'
import {
  formatProfilePercent,
  type getLeadingCharacterTraits,
  type ProfileSection,
  RESULT_SECTIONS,
} from '../_lib/profile-sections'
import type { ReportMethodology } from '../_lib/result-report'
import { CONFIDENCE_THRESHOLDS, type ScaleConfidence, SCORING_VERSION } from '../_lib/scoring-core'
import { makeGuideInput } from '../guide/guide-input'
import { Portrait, TraitExploration } from './character-journey'
import { GuideReader } from './guide-reader'
import { InstructionEditor } from './instruction-editor'
import { PracticeBookmarkButton } from './practice-bookmark'
import { ReportCharts, type ReportChartsProps } from './report-charts'
import './result-chapters.css'

export interface ReviewParts {
  story: React.ReactNode
  practice: React.ReactNode
  guide: React.ReactNode
  map: React.ReactNode
  active?: string
  onAxis: (code: PersonalityTypeCode) => void
}

export interface TraitReviewProps extends ReturnType<typeof getLeadingCharacterTraits> {
  confidence?: Partial<Record<ScaleCode, ScaleConfidence>> | null
  userId?: string | null
  evidence?: Evidence
  layout?: (parts: ReviewParts) => React.ReactNode
  onRead?: (code: ScaleCode) => React.ReactNode
  demo?: boolean
  charts: ReportChartsProps
  instruction?: { source: 'session' | 'cumulative'; methodology?: ReportMethodology; forecast?: GuideForecast | null }
}

/** Общая глава примера, порции и накопительного профиля. Выбор один для истории, карты и практики. */
export function TraitReview(
  { leaders, onlyZeros, confidence, userId, demo, evidence, charts, instruction, layout, onRead }: TraitReviewProps,
) {
  const locale = useLocale()
  const ru = locale === 'ru'
  const t = useTranslations('quiz.portionSummary')
  const sections = useTranslations('profileSections')
  const labels = useTranslations('home')
  const demoText = useTranslations('example')
  const [selected, setSelected] = useState<PersonalityTypeCode>()
  const [axis, setAxis] = useState<string>()
  const [section, setSection] = useState<ProfileSection | 'all'>('all')
  useEffect(() => {
    function readAxis() {
      const id = window.location.hash.slice(1)
      const match = charts.radar.data.find((row) => id === 'axis-' + row.type)
      if (!match) { return }
      setAxis(match.type)
      setSection('all')
    }
    readAxis()
    window.addEventListener('hashchange', readAxis)
    return () => window.removeEventListener('hashchange', readAxis)
  }, [charts.radar.data])
  function chooseStoryAxis(code: PersonalityTypeCode | undefined) {
    setAxis(code)
    const group = RESULT_SECTIONS.find(({ title }) => title === section)
    if (code && group && !group.codes.some((candidate) => candidate === code)) { setSection('all') }
  }
  function chooseTrait(code: PersonalityTypeCode | undefined) {
    setSelected(code)
    chooseStoryAxis(code)
  }
  const options = leaders.flatMap(({ code, score, interval }) => {
    const practices = getGrowthPractices(code)
    const index = practices.findIndex((practice) => practice.example)
    const practice = practices[index]
    const example = practice?.example?.[ru ? 'ru' : 'en']
    if (!example) { return [] }
    return [{ code, score, interval, example, practice, index }]
  })
  const current = options.find(({ code }) => code === selected) ?? options[0]
  const reading = current && getCharacterReading(current.code, locale)
  const low = current && (confidence?.[current.code] === 'low' || current.interval.n < CONFIDENCE_THRESHOLDS.moderate)
  const tied = current
    && options.some((option) => option.code !== current.code && option.interval.tieGroup === current.interval.tieGroup)

  const story = (
    <div data-trait-review="">
      <div className="album-heading hz-row">
        <p className="hz-kicker">
          {ru ? 'Глава I' : 'Chapter I'} &nbsp; / &nbsp;{' '}
          {demo ? demoText('traits') : ru ? 'Ваши реакции' : 'Your reactions'}
        </p>
      </div>
      {demo && <p className="hz-note">{demoText('read')}</p>}
      {options.length > 1 && current && (
        <>
          <select
            className="hz-field result-trait-select"
            aria-label={t('choose')}
            value={current.code}
            onChange={(event) => chooseTrait(options.find(({ code }) => code === event.target.value)?.code)}
          >
            {options.map(({ code, example }) => <option key={code} value={code}>{example.title}</option>)}
          </select>
          <div className="hz-row result-trait-options" role="group" aria-label={t('choose')}>
            {options.map(({ code, example }) => (
              <button
                key={code}
                type="button"
                className="hz-chip"
                aria-pressed={code === current.code}
                onClick={() => chooseTrait(code)}
              >
                {example.title}
              </button>
            ))}
          </div>
        </>
      )}
      {current
        ? (
          <>
            <h2 className="hz-chapter" aria-live="polite">{current.example.title}</h2>
            <a
              className="hz-link result-axis-link"
              href="#quiz-result-radar"
              onClick={() => chooseStoryAxis(current.code)}
            >
              <LuRadar aria-hidden />
              <span>
                {formatArchetypeName(getPersonalityType(current.code), ru)} ·{' '}
                <span className="hz-score">{formatProfilePercent(current.score, locale)}</span>
              </span>
              <LuArrowRight aria-hidden />
            </a>
            <p className="hz-note">{t('traitAnswers', { count: current.interval.n })}</p>
            <p className="hz-note">{t('score')}</p>
            {low && <p className="hz-note">{t('few')}</p>}
            {tied && <p className="hz-note">{t('close')}</p>}
            {reading && (
              <div className="hz-voice hz-self">
                <p>{ru ? 'Возможная реакция' : 'A possible reaction'}</p>
                <p className="hz-quote">{ru ? '«' : '“'}{reading.motto}{ru ? '»' : '”'}</p>
              </div>
            )}
            <h3>
              <LuSun aria-hidden /> {labels('strength')}
            </h3>
            <p className="hz-copy">{current.example.strength}</p>
            <h3>
              <LuMoon aria-hidden /> {labels('trap')}
            </h3>
            <p className="hz-copy">{current.example.trap}</p>
            <a href="#result-practice" className="hz-link">
              {t('practice')} <LuArrowDown aria-hidden />
            </a>
          </>
        )
        : (
          <>
            <p className="hz-title">{onlyZeros ? sections('zeroCharacterScores') : t('noTrait')}</p>
            <p className="hz-copy">{t('reflect')}</p>
          </>
        )}
    </div>
  )
  const map = (
    <ReportCharts
      {...charts}
      onRead={onRead}
      active={axis ?? current?.code}
      onSelect={setAxis}
      section={section}
      onSectionChange={setSection}
      demo={demo}
    />
  )
  const guide = !demo && instruction && (
    <div id="my-instruction" tabIndex={-1} data-print-hide="">
      {layout && (
        <div data-horizon="auto">
          <a className="hz-link" href="#guide-card">
            {ru ? 'Открыть короткую карточку для близких' : 'Open my short card for others'}
          </a>
        </div>
      )}
      <GuideReader
        owner={userId ?? null}
        lang={ru ? 'ru' : 'en'}
        forecast={instruction.forecast}
        onAxis={chooseStoryAxis}
        input={makeGuideInput({
          source: instruction.source,
          date: instruction.methodology?.calculatedAt ?? null,
          scores: charts.scores ?? {},
          relevantCounts: charts.relevantCounts,
          confidence,
          bankVersion: instruction.methodology?.bankVersion ?? QUESTION_BANK_VERSION,
          scoringVersion: instruction.methodology?.scoringVersion ?? SCORING_VERSION,
        })}
      />
      <InstructionEditor
        embedded
        owner={userId}
        lang={ru ? 'ru' : 'en'}
        source={instruction.source}
        draft={buildInstructionDraft({
          scores: charts.scores ?? {},
          relevantCounts: charts.relevantCounts ?? {},
          confidence: confidence ?? {},
          bankVersion: instruction.methodology?.bankVersion ?? QUESTION_BANK_VERSION,
          scoringVersion: instruction.methodology?.scoringVersion ?? SCORING_VERSION,
        }, ru ? 'ru' : 'en')}
      />
    </div>
  )
  const practice = current && (
    <section className="result-paper" data-horizon="chapter">
      <div className="hz-wrap" id="result-practice" tabIndex={-1}>
        <p className="hz-kicker">{ru ? 'Глава II' : 'Chapter II'} &nbsp; / &nbsp; {ru ? 'Практика' : 'Practice'}</p>
        <h2 className="hz-chapter">{t('practice')}</h2>
        <div className={demo ? undefined : 'hz-spread'}>
          <div>
            <p className="hz-quote">{ru ? current.practice.text : current.practice.textEn}</p>
            {userId && (
              <PracticeBookmarkButton
                key={userId + current.code}
                userId={userId}
                code={current.code}
                index={current.index}
              />
            )}
          </div>
          {!demo && <Portrait traits={[current, ...options.filter(({ code }) => code !== current.code)]} />}
        </div>
        {!demo && <TraitExploration trait={current} evidence={evidence} />}
      </div>
    </section>
  )
  if (layout) { return layout({ story, practice, guide, map, active: axis ?? current?.code, onAxis: chooseStoryAxis }) }
  return (
    <>
      <section data-horizon="auto" id="result-story" className="result-story" tabIndex={-1}>
        <div className="hz-wrap">
          <div className="hz-divider" aria-hidden>✧</div>
          <div className="hz-spread">{story}{map}</div>
          {guide}
        </div>
      </section>
      {practice}
    </>
  )
}
