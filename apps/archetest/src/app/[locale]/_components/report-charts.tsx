'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type ComponentProps, useEffect, useMemo, useRef, useState } from 'react'
import { LuChevronDown } from 'react-icons/lu'
import {
  DARK_TRIAD_CODES,
  EVERYDAY_SCALES,
  formatArchetypeName,
  getPersonalityType,
  HEXAGRAM_SCALE_CODES,
  isEverydayScale,
  LIGHT_TRIAD_CODES,
  PERSONALITY_TYPES,
  type ScaleCode,
  STATE_CODES,
} from '../_data/personality-types'
import { topics } from '../_lib/experience-topics'
import {
  formatProfilePercent,
  getProfileDefinitionKey,
  getProfileScale,
  isPreliminaryScale,
  type ProfileSection,
  RESULT_SECTIONS,
} from '../_lib/profile-sections'
import { radarAxisLabel } from '../_lib/radar-sectors'
import { HexagramChart } from './hexagram-chart'
import { PersonalityRadarChart } from './personality-radar-chart'
import { ReportStateScales } from './report-state-scales'

type ScaleValues = Partial<Record<ScaleCode, number>>
export interface ReportChartsProps {
  radar: ComponentProps<typeof PersonalityRadarChart>
  scores?: ScaleValues
  relevantCounts?: ScaleValues | null
  radarOpen?: boolean
  panelVisible?: boolean
}

const RADAR = 'quiz-result-radar'
const TRIADS = 'report-hexagram'
const RADAR_SECTIONS = ['all', ...RESULT_SECTIONS.map(({ title }) => title)] as const

interface ReportChartControls {
  active?: string
  onSelect: (code: string) => void
  section: ProfileSection | 'all'
  onSectionChange: (section: ProfileSection | 'all') => void
  demo?: boolean
  onRead?: (code: ScaleCode) => React.ReactNode
}

export function ReportCharts({
  radar,
  scores,
  relevantCounts,
  radarOpen = true,
  panelVisible = true,
  active,
  onSelect,
  section,
  onSectionChange,
  demo,
  onRead,
}: ReportChartsProps & ReportChartControls) {
  const locale = useLocale()
  const ru = locale === 'ru'
  const t = useTranslations('profileSections')
  const nav = useTranslations('quiz.resultNavigation')
  const groups = useTranslations('hexagram')
  const radarText = useTranslations('radar')
  const measured = scores
    && HEXAGRAM_SCALE_CODES.every((code) => getProfileScale(code, scores, relevantCounts).score !== null)
  const [triadsRequested, setTriads] = useState(false)
  // В старом профиле без накопленных баллов доступен только радар.
  const triads = !!scores && triadsRequested
  const [nearby, setNearby] = useState(false)
  const chart = useRef<HTMLDivElement>(null)
  const pendingAnchor = useRef<string | null>(null)
  const visible = panelVisible && (radarOpen || nearby)

  // На телефоне откладываем тяжёлую диаграмму до прокрутки или явного перехода.
  useEffect(() => {
    if (!panelVisible || visible || !chart.current || typeof IntersectionObserver === 'undefined') { return }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNearby(true) }
    }, { rootMargin: '200px' })
    observer.observe(chart.current)
    return () => observer.disconnect()
  }, [visible, panelVisible])

  useEffect(() => {
    const followAnchor = () => {
      const hash = window.location.hash.slice(1)
      const id = hash.startsWith('axis-') ? RADAR : hash
      if (id !== RADAR && id !== TRIADS) { return }
      pendingAnchor.current = document.getElementById(id)?.hidden ? id : null
      setTriads(id === TRIADS)
      setNearby(true)
    }
    followAnchor()
    window.addEventListener('hashchange', followAnchor)
    return () => window.removeEventListener('hashchange', followAnchor)
  }, [])

  // Если при переходе панель была скрыта, браузер сам не сможет прокрутить до неё.
  useEffect(() => {
    const id = triads ? TRIADS : RADAR
    if (!visible || pendingAnchor.current !== id) { return }
    const panel = document.getElementById(id)
    panel?.focus({ preventScroll: true })
    panel?.scrollIntoView?.({ block: 'start' })
    pendingAnchor.current = null
  }, [triads, visible])

  function chooseView(showTriads: boolean) {
    setTriads(showTriads)
    setNearby(true)
    // Прямая ссылка на уже открытый вид должна сработать и после смены вкладки.
    if (window.location.hash === '#' + (showTriads ? RADAR : TRIADS)) {
      window.history.replaceState(window.history.state, '', '#' + (showTriads ? TRIADS : RADAR))
    }
  }

  const { data, comparisonData } = useMemo(() => {
    const group = RESULT_SECTIONS.find(({ title }) => title === section)
    if (!group) { return radar }
    const codes = new Set<string>(group.codes)
    const data = radar.data.filter(({ type }) => codes.has(type))
    const visibleCodes = new Set(data.map(({ type }) => type))
    const comparisonData = radar.comparisonData?.filter(({ type }) => visibleCodes.has(type))
    return { data, comparisonData }
  }, [radar, section])
  const firstMeasured = data.find((row) => row.value !== null)
  const firstComparison = comparisonData?.find((row) => row.value !== null)
  const emptySection = section !== 'all' && !firstMeasured && !firstComparison
  const selected = data.find((row) => row.type === active)
    ?? firstMeasured
    ?? data.find((row) => row.type === firstComparison?.type)
    ?? data[0]
  const type = [...PERSONALITY_TYPES, ...EVERYDAY_SCALES].find(({ code }) => code === selected?.type)
  const average = comparisonData?.find((row) => row.type === selected?.type)
  const percent = (value: number | null) => value === null ? t('noData') : formatProfilePercent(value, locale)
  const reading = selected && type && (
    <div className="hz-panel result-scale" data-result-reading="">
      <div className="result-scale-heading">
        <label htmlFor="result-scale" className="hz-kicker">
          {type.code} &nbsp; / &nbsp; {ru ? 'Выберите шкалу' : 'Select a scale'} <LuChevronDown aria-hidden />
        </label>
        <select
          id="result-scale"
          aria-label={ru ? 'Выберите шкалу' : 'Select a scale'}
          value={selected.type}
          onChange={(event) => onSelect(event.target.value)}
        >
          {data.map((row) => <option key={row.type} value={row.type}>{radarAxisLabel(row.type)} · {row.label}</option>)}
        </select>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div className="result-values">
          <p className="hz-title">{selected.label}</p>
          <span className="hz-score hz-self">
            {percent(selected.value)}
            {comparisonData && <small>{radar.title}</small>}
          </span>
          {comparisonData && (
            <span className="hz-score hz-peer">
              {percent(average?.value ?? null)}
              <small>{radar.comparisonTitle}</small>
            </span>
          )}
        </div>
        <p className="hz-note">{t('answered', { count: selected.answered ?? t('unknown') })}</p>
        <p className="hz-copy">{t(getProfileDefinitionKey(type.code))}</p>
        {isEverydayScale(type.code) && selected.value !== null
          && isPreliminaryScale({ answered: selected.answered ?? null, confidence: null }) && (
          <p className="hz-note">{ru ? 'Предварительный результат' : 'Preliminary result'}</p>
        )}
        {onRead?.(type.code)}
      </div>
    </div>
  )
  return (
    <div className="result-charts" data-report-charts="" ref={chart}>
      <div className="result-chart-head">
        <p className="hz-title">{ru ? 'Карта характера' : 'Character map'}</p>
        {scores && (
          <div className="hz-row" role="group" aria-label={ru ? 'Вид графика' : 'Chart view'}>
            <button
              type="button"
              className="hz-chip"
              aria-pressed={!triads}
              aria-controls={RADAR}
              onClick={() => chooseView(false)}
            >
              {nav('radar')}
            </button>
            <button
              type="button"
              className="hz-chip"
              aria-pressed={triads}
              aria-controls={TRIADS}
              onClick={() => chooseView(true)}
            >
              {nav('triads')}
            </button>
          </div>
        )}
      </div>
      <section id={RADAR} hidden={triads} tabIndex={-1} aria-label={nav('radar')}>
        <div className="result-radar-filter">
          <p id="radar-section-label" className="hz-note">{radarText('section')}</p>
          <div className="hz-row" role="group" aria-labelledby="radar-section-label">
            {RADAR_SECTIONS.map((value) => (
              <button
                key={value}
                type="button"
                className="hz-chip"
                aria-pressed={section === value}
                onClick={() => {
                  onSectionChange(value)
                  setNearby(true)
                }}
              >
                {value === 'all' ? radarText('allScales') : value === 'triads' ? radarText('triadScales') : t(value)}
              </button>
            ))}
          </div>
        </div>
        {section === 'states'
          ? (
            <ReportStateScales
              scales={STATE_CODES.map((code) => {
                const row = data.find(({ type }) => type === code)
                return {
                  code,
                  label: row?.label ?? formatArchetypeName(getPersonalityType(code), ru),
                  value: row?.value ?? null,
                  answered: row?.answered,
                  comparison: comparisonData?.find(({ type }) => type === code)?.value ?? null,
                }
              })}
              onRead={onRead}
              title={radar.title}
              comparisonTitle={radar.comparisonTitle}
              hasComparison={!!comparisonData}
              selectedCode={STATE_CODES.find((code) => code === active) ?? selected?.type ?? STATE_CODES[0]}
              onSelect={onSelect}
            />
          )
          : (
            <>
              <div className="result-series hz-row">
                <span className="hz-series hz-self">{radar.title}</span>
                {radar.comparisonData && <span className="hz-series hz-peer">{radar.comparisonTitle}</span>}
                <span className="hz-note">0–100%</span>
              </div>
              <p className="hz-note result-radar-empty" aria-live="polite">
                {emptySection && radarText('emptySection')}
              </p>
              {visible && !triads && data.length > 0
                ? (
                  <PersonalityRadarChart
                    {...radar}
                    data={data}
                    comparisonData={comparisonData}
                    onScaleSelect={onSelect}
                    selectedCode={selected?.type}
                    showSectors={section === 'all'}
                  >
                    {reading}
                  </PersonalityRadarChart>
                )
                : (
                  <>
                    {!visible && (
                      <button type="button" className="hz-link" onClick={() => chooseView(false)}>
                        {ru ? 'Показать радар' : 'Show radar'}
                      </button>
                    )}
                    {reading}
                  </>
                )}
            </>
          )}
      </section>
      {scores && (
        <div hidden={!triads && !!measured}>
          <p className="hz-title" id={TRIADS} hidden={!triads} tabIndex={-1}>{t('hexagram')}</p>
          {measured
            ? <HexagramChart scores={scores} showNarrative relevantCounts={relevantCounts} />
            : (
              <>
                <p className="hz-note">{t('hexagramPartial')}</p>
                {triads && (
                  <div data-partial-triads="">
                    {[
                      LIGHT_TRIAD_CODES,
                      DARK_TRIAD_CODES,
                      HEXAGRAM_SCALE_CODES.filter((code) =>
                        !LIGHT_TRIAD_CODES.includes(code) && !DARK_TRIAD_CODES.includes(code)
                      ),
                    ].map((codes, i) => (
                      <section key={codes[0]}>
                        <h3 className="hz-title">
                          {i === 2 ? t('other') : groups(i === 0 ? 'lightTriad' : 'darkTriad')}
                        </h3>
                        {codes.map((code) => {
                          const scale = getProfileScale(code, scores, relevantCounts, radar.confidence)
                          return (
                            <p key={code} data-axis={code}>
                              {formatArchetypeName(getPersonalityType(code), ru)} · {code} ·{' '}
                              {scale.score === null ? t('noData') : (
                                <>
                                  <strong className="hz-self">{formatProfilePercent(scale.score, locale)}</strong>
                                  <span className="hz-note">
                                    · {t('answered', { count: scale.answered ?? t('unknown') })}
                                    {isPreliminaryScale(scale) && (ru ? ' · предварительно' : ' · preliminary')}
                                  </span>
                                </>
                              )}
                            </p>
                          )
                        })}
                      </section>
                    ))}
                  </div>
                )}
              </>
            )}
          {onRead && triads && (
            <div className="hz-row">
              {topics.filter((topic) => topic.id === 'light' || topic.id === 'dark').map((topic) => (
                <a key={topic.id} href={'#reading-' + topic.id} className="hz-link">
                  {ru ? 'Читать главу' : 'Read chapter'} · {topic[ru ? 'ru' : 'en'][0]}
                </a>
              ))}
            </div>
          )}
          {!demo && <a href="#report-triads" className="hz-link">{t('hexagramDetails')}</a>}
        </div>
      )}
    </div>
  )
}
