'use client'

import { useIsHydrated } from '@letar/hooks'
import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { EXPERIMENTAL_SCALES, type PersonalityTypeCode, type ScaleCode } from '../_data/personality-types'
import { QUESTION_BANK_VERSION } from '../_data/question-bank-version'
import {
  ATTENTION_CODES,
  AUDHD_SOURCE_URL,
  formatProfilePercent,
  getPersonalCharacterTraits,
  getTriadCodesByScore,
  isFocusScale,
  isPreliminaryScale,
  PROFILE_SECTIONS,
} from '../_lib/profile-sections'
import { groupRadarAxes, radarSectorArc } from '../_lib/radar-sectors'
import {
  buildResultReport,
  type ReportMethodology,
  type ResultReportInput,
  type ResultReportRow,
} from '../_lib/result-report'
import { SCORING_VERSION } from '../_lib/scoring-core'
import { RadarSectorLegend } from './radar-sectors'
import './result-report.css'

interface ResultReportProps extends Omit<ResultReportInput, 'locale'> {
  id: string
  source: 'session' | 'cumulative'
  format?: 'full' | 'brief'
  subject?: string
  methodology?: ReportMethodology
  /** Экспериментальный блок — только для кабинета, в прежних границах доступа. */
  experimentalScores?: Partial<Record<ScaleCode, number>> | null
  experimentalCounts?: Partial<Record<ScaleCode, number>> | null
}

/** Полный отчёт лежит вне экранных контейнеров: их overflow и скрытые вкладки не обрезают PDF. */
export function ResultReport(
  { id, source, format = 'full', subject, methodology, experimentalScores, experimentalCounts, ...input }:
    ResultReportProps,
) {
  const locale = useLocale()
  const t = useTranslations('resultReport')
  const sections = useTranslations('profileSections')
  const details = useTranslations('profileDetails')
  const hydrated = useIsHydrated()
  const [createdAt] = useState(() => new Date())
  if (!hydrated) {
    return null
  }
  const calculatedAt = methodology?.calculatedAt ? new Date(methodology.calculatedAt) : createdAt
  const metadataLine = t('methodology', {
    date: new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(calculatedAt),
    bank: methodology?.bankVersion ?? QUESTION_BANK_VERSION,
    scoring: methodology?.scoringVersion ?? SCORING_VERSION,
  })
  if (format === 'brief') {
    return createPortal(
      <BriefReport id={id} source={source} metadataLine={metadataLine} input={input} />,
      document.body,
    )
  }
  const rows = buildResultReport({ ...input, locale })
  const rowsByCode = new Map(rows.map((row) => [row.code, row]))
  const leading = getPersonalCharacterTraits(input.scores, input.relevantCounts, input.confidence).leaders.map((
    { code },
  ) => code)
  const rankByCode = new Map(leading.map((code, index) => [code, index + 1]))
  const groups = PROFILE_SECTIONS.map(({ title, codes }) => ({
    title,
    codes: title === 'character'
      ? [...leading, ...codes.filter((code) => !rankByCode.has(code))]
      : title === 'triads'
      ? getTriadCodesByScore(input.scores, input.relevantCounts)
      : codes,
  }))
  const detailCodes = new Set(groups.flatMap(({ codes }) => codes))
  const percent = (value: number | null) => value === null ? t('noData') : formatProfilePercent(value, locale)
  const label = (row: ResultReportRow) => isFocusScale(row.code) ? sections(`scales.${row.code}.label`) : row.label
  const isRu = locale === 'ru'

  function scaleTable(codes: readonly PersonalityTypeCode[], section?: 'character' | 'triads') {
    return (
      <table>
        <thead>
          <tr>
            <th>{t('code')}</th>
            <th>{t('scale')}</th>
            <th>{t('score')}</th>
            <th>{t('answered')}</th>
            <th>{t('coverage')}</th>
          </tr>
        </thead>
        <tbody>
          {codes.map((code) => {
            const row = rowsByCode.get(code)!
            const rank = section === 'character' ? rankByCode.get(code) : undefined
            return (
              <tr key={code} data-report-summary-scale={code}>
                <td>{code}</td>
                <td>
                  {rank === undefined ? label(row) : sections('leadingRank', { rank, label: label(row) })}
                  {row.clinical && <small>{row.clinical}</small>}
                  {section === 'triads' && <small>{sections(`triadDescriptions.${code}`)}</small>}
                </td>
                <td>{percent(row.score)}</td>
                <td>{row.answered ?? t('unknown')}</td>
                <td>
                  {row.confidence ? t(`confidence.${row.confidence}`) : row.answered === 0 ? t('noData') : t('unknown')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    )
  }

  return createPortal(
    <article
      id={id}
      data-horizon="chapter"
      data-result-report=""
      data-report-format="full"
      className="result-report"
      lang={locale}
    >
      <div className="report-cover">
        <p className="report-brand">ARCHETEST · {t('source.' + source)}</p>
        <h1>{t('title')}</h1>
        {subject && <p className="report-subject">{subject}</p>}
        <p data-report-methodology="">{metadataLine}</p>
        <p>{sections('scoreMeaning')}</p>
        <p>{t('limits')}</p>
        <p className="report-note">{t('countsNote')}</p>
        {!input.relevantCounts && <p className="report-note">{sections('answerCountsUnavailable')}</p>}
      </div>

      {groups.map(({ title, codes }) => (
        <section className="report-table-section" key={title} data-report-section={title}>
          <h2>{sections(title)}</h2>
          {title === 'neurodivergence'
            ? (
              <>
                <p>{sections('neurodivergenceNote')}</p>
                <h3>{sections('attention')}</h3>
                {scaleTable(ATTENTION_CODES)}
                {scaleTable(['ASD'])}
                <div className="report-education">
                  <h3>{sections('audhdTitle')}</h3>
                  <p>{sections('audhdDescription')}</p>
                  <p className="report-note">
                    <a href={AUDHD_SOURCE_URL}>{sections('audhdSource')}</a>
                  </p>
                </div>
              </>
            )
            : scaleTable(codes, title === 'character' || title === 'triads' ? title : undefined)}
        </section>
      ))}

      <section className="report-radar-section">
        <h2>{t('radar')}</h2>
        <ReportRadar rows={rows} title={t('radar')} />
        <p className="report-note">{t('radarNote')}</p>
      </section>

      <section className="report-details">
        <h2>{t('detailsTitle')}</h2>
        <p>{t('recommendationsNote')}</p>
        {[...detailCodes].map((code) => {
          const row = rowsByCode.get(code)!
          return (
            <section key={row.code} className="report-scale" data-report-scale={row.code}>
              <h3>{row.code} · {label(row)} — {percent(row.score)}{row.beta ? ` · ${t('beta')}` : ''}</h3>
              {row.clinical && <p className="report-note">{row.clinical}</p>}
              <p>{isFocusScale(code) ? sections(`scales.${code}.description`) : row.description}</p>
              {!row.canInterpret
                ? (
                  <p className="report-note">
                    {sections('answered', { count: row.answered ?? sections('unknown') })}.{' '}
                    {t(row.score === null ? 'noInterpretation' : 'limitedInterpretation')}
                  </p>
                )
                : (
                  <>
                    {isPreliminaryScale(row) && (
                      <p className="report-note">
                        {sections('answered', { count: row.answered ?? sections('unknown') })}.{' '}
                        {details('lowConfidenceNote')}
                      </p>
                    )}
                    {row.whenHigh && (
                      <p>
                        <strong>{t('context')}</strong>
                        {row.whenHigh}
                      </p>
                    )}
                    <h4>{t('practices')}</h4>
                    <ul>{row.practices.map((practice) => <li key={practice}>{practice}</li>)}</ul>
                  </>
                )}
            </section>
          )
        })}
      </section>

      {experimentalScores && (
        <section className="report-experimental">
          <h2>{t('experimentalTitle')}</h2>
          <p>{t('experimentalNote')}</p>
          {EXPERIMENTAL_SCALES.map((scale) => {
            const count = experimentalCounts?.[scale.code] ?? 0
            const value = experimentalScores[scale.code]
            const score = count > 0 && value !== undefined && Number.isFinite(value) && value >= 0 && value <= 100
              ? value
              : null
            return (
              <section key={scale.code} className="report-scale">
                <h3>{scale.code} · {isRu ? scale.label : scale.labelEn} — {percent(score)} · {t('beta')}</h3>
                <p>{isRu ? scale.description : scale.descriptionEn}</p>
                <p>{t('answered')}: {count}</p>
                {score === null && <p>{t('noInterpretation')}</p>}
              </section>
            )
          })}
        </section>
      )}
      <footer>{t('limits')} · archetest.letar.best</footer>
    </article>,
    document.body,
  )
}

function BriefReport({ id, source, metadataLine, input }: {
  id: string
  source: ResultReportProps['source']
  metadataLine: string
  input: Omit<ResultReportInput, 'locale'>
}) {
  const locale = useLocale()
  const t = useTranslations('resultReport')
  const sections = useTranslations('profileSections')
  const details = useTranslations('profileDetails')
  const rows = buildResultReport({ ...input, locale, showClinical: false })
  const { leaders, onlyZeros } = getPersonalCharacterTraits(input.scores, input.relevantCounts, input.confidence)
  const leading = leaders.flatMap(({ code }) => rows.filter((row) => row.code === code))
  const practice = leading.find((row) => row.practices.length > 0)?.practices[0]

  return (
    <article
      id={id}
      data-horizon="chapter"
      data-result-report=""
      data-report-format="brief"
      className="result-report"
      lang={locale}
    >
      <div className="report-cover">
        <p className="report-brand">ARCHETEST · {t(`source.${source}`)}</p>
        <h1>{t('briefTitle')}</h1>
        <p data-report-methodology="">{metadataLine}</p>
      </div>
      {leading.length > 0
        ? (
          <section>
            <h2>{sections('character')}</h2>
            <ul>
              {leading.map((row) => (
                <li key={row.code} data-brief-trait={row.code}>
                  <strong>{row.label}</strong> ·{' '}
                  {row.score === null ? t('noData') : formatProfilePercent(row.score, locale)}
                  {' · '}
                  {sections('answered', { count: row.answered ?? sections('unknown') })}
                  {isPreliminaryScale(row) && <p className="report-note">{details('lowConfidenceNote')}</p>}
                </li>
              ))}
            </ul>
          </section>
        )
        : <p>{sections(onlyZeros ? 'zeroCharacterScores' : 'noCharacterData')}</p>}
      {practice && (
        <section data-brief-practice="">
          <h2>{t('briefPractice')}</h2>
          <p>{practice}</p>
        </section>
      )}
      <footer>{t('limits')}</footer>
    </article>
  )
}

/** Фиксированный SVG для бумаги: не зависит от ширины скрытого ResponsiveContainer. */
function ReportRadar({ rows, title }: { rows: ResultReportRow[]; title: string }) {
  const center = 210
  const radius = 160
  const groups = groupRadarAxes(rows, (row) => row.code)
  const sectors = groups.map(({ title, points }) => ({ title, points: points.map(({ code }) => code) }))
  const rowsInOrder = groups.flatMap(({ points }) => points)
  const angleAt = (index: number) => (index / rows.length) * Math.PI * 2 - Math.PI / 2
  const point = (index: number, value: number) => {
    const angle = angleAt(index)
    return { x: center + Math.cos(angle) * radius * value / 100, y: center + Math.sin(angle) * radius * value / 100 }
  }
  return (
    <>
      <svg viewBox="0 0 420 420" role="img" aria-label={title} className="report-radar">
        <title>{title}</title>
        {[25, 50, 75, 100].map((value) => (
          <g key={value}>
            <circle cx={center} cy={center} r={radius * value / 100} className="report-grid" />
            <text x={center + 4} y={center - radius * value / 100 + 12} className="report-ring-label">{value}%</text>
          </g>
        ))}
        {sectors.map((sector) => {
          const firstAngle = angleAt(rowsInOrder.findIndex(({ code }) => code === sector.points[0]))
          return (
            <path
              key={sector.title}
              aria-hidden="true"
              className="radar-sector-arc"
              data-radar-sector={sector.title}
              d={radarSectorArc(center, center, radius + 9, firstAngle, sector.points.length, rows.length)}
            />
          )
        })}
        {rowsInOrder.map((row, i) => {
          const end = point(i, 100)
          const label = point(i, 116)
          const current = point(i, row.score ?? 0)
          const nextRow = rowsInOrder[(i + 1) % rows.length]
          const next = point(i + 1, nextRow.score ?? 0)
          return (
            <g key={row.code}>
              <line x1={center} y1={center} x2={end.x} y2={end.y} className="report-grid" />
              <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="central" className="report-axis">
                {row.code}
              </text>
              {row.score !== null && (
                <>
                  {nextRow.score !== null && (
                    <line x1={current.x} y1={current.y} x2={next.x} y2={next.y} className="report-value" />
                  )}
                  <circle cx={current.x} cy={current.y} r={3} className="report-dot" />
                </>
              )}
            </g>
          )
        })}
      </svg>
      <RadarSectorLegend sectors={sectors} />
    </>
  )
}
