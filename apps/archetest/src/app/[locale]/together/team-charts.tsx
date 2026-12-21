'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { getScaleDisplayCode, getScaleName } from '../_data/personality-types'
import { formatProfilePercent, getProfileDefinitionKey } from '../_lib/profile-sections'
import type { Point } from './model'
import { axes, coordinates, dark, light, segments } from './overlay'
import type { TeamMember } from './team-analysis'
import { Title, useCopy } from './ui'
import './team-charts.css'

type Code = Point['code']
type Props = { members: TeamMember[]; selected: Code; onSelect: (code: Code) => void }
type Series = { member: TeamMember; index: number; dimmed: boolean }

const radar = axes('all')
const triadAxes = axes('both')
const colors = [
  'hz-self',
  'hz-peer',
  'team-third',
  'team-fourth',
  'team-fifth',
  'team-sixth',
  'team-seventh',
  'team-eighth',
]
const dashes = [undefined, '6 4', '1 4', '8 3 1 3', '3 3', '12 5', '5 3 1 3 1 3', '10 3 3 3']
const shapes = [
  'M0 -4.5L4 3H-4Z',
  'M-4 0H4M0 -4V4',
  'M-4 -3H4L0 4.5Z',
  'M-3 -3L3 3M-3 3L3 -3',
  'M-4 0L-2 -3.5H2L4 0L2 3.5H-2Z',
]

function score(member: TeamMember, code: Code) {
  return member.scores.find((point) => point.code === code)?.score
}

function scaleName(code: Code, triads: boolean, lang: string) {
  return getScaleName(code, triads ? { audience: 'construct', triadAlias: true } : { audience: 'user' }, lang === 'ru')
}

function Dot({ index, x, y }: { index: number; x: number; y: number }) {
  if (index === 0) { return <circle cx={x} cy={y} r="3" fill="currentColor" /> }
  if (index >= 3) {
    return (
      <path
        d={shapes[index - 3]}
        transform={`translate(${x} ${y})`}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
    )
  }
  return (
    <rect
      x={x - 3.5}
      y={y - 3.5}
      width="7"
      height="7"
      transform={index === 1 ? `rotate(45 ${x} ${y})` : undefined}
      stroke="currentColor"
      strokeWidth="1.8"
      fill="none"
    />
  )
}

export function TeamMarker({ index }: { index: number }) {
  return (
    <svg className={`team-marker ${colors[index]}`} aria-hidden="true" viewBox="0 0 36 14" width="36" height="14">
      <Dot index={index} x={6} y={7} />
      <path d="M15 7H35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={dashes[index]} />
    </svg>
  )
}

function Plot({ series, selected, onSelect, triads }: Omit<Props, 'members'> & { series: Series[]; triads: boolean }) {
  const { tr, lang } = useCopy()
  const t = useTranslations('profileSections')
  const title = triads
    ? tr('Светлая и тёмная триады', 'Light and dark triads')
    : tr('Радар личности', 'Personality radar')
  const codes = triads ? triadAxes : radar
  const groups = triads ? [light, dark] : [radar]
  const active = codes.includes(selected)
    ? selected
    : codes.find((c) => series.some(({ member }) => score(member, c) !== undefined)) ?? codes[0]
  const label = (code: Code) => getScaleDisplayCode(code, { triadAlias: triads })
  const caption = (code: Code) => label(code) + ' · ' + scaleName(code, triads, lang)
  const at = (code: Code, value: number) => coordinates(code, codes, triads, value)
  const xy = (code: Code, value: number) => {
    const { x, y } = at(code, value)
    return `${x},${y}`
  }
  return (
    <article className="team-plot" id={triads ? 'team-triads' : undefined} tabIndex={-1} aria-label={title}>
      <header>
        <Title level={3}>{title}</Title>
        <p className="hz-note">
          {triads
            ? tr('Светлая ↑ HUM, FAI, KAN · Тёмная ↓ PSY, NAR, MAC', 'Light ↑ HUM, FAI, KAN · Dark ↓ PSY, NAR, MAC')
            : tr('27 шкал · от 0 в центре до 100% на краю', '27 scales · 0 at the centre, 100% at the edge')}
        </p>
      </header>
      <svg className="team-diagram" viewBox="0 0 360 360" role="group" aria-label={title}>
        <g aria-hidden="true" fill="none" stroke="var(--hz-rule)">
          {[25, 50, 75, 100].map((value) =>
            triads
              ? groups.map((group) => (
                <polygon
                  key={value + group[0]}
                  points={group.map((c) => xy(c, value)).join(' ')}
                />
              ))
              : <circle key={value} cx="180" cy="180" r={180 - at(codes[0], value).y} />
          )}
          {codes.map((code) => (
            <path
              key={code}
              d={`M180 180 L${xy(code, 100)}`}
              stroke={code === active ? 'var(--hz-ink)' : undefined}
              strokeDasharray={code === active ? '3 3' : undefined}
            />
          ))}
        </g>
        {series.map(({ member, index, dimmed }) => {
          const point = (code: Code) => xy(code, score(member, code)!)
          return (
            <g
              aria-hidden="true"
              key={member.id}
              className={colors[index]}
              data-series={index}
              opacity={dimmed ? 0.15 : 1}
            >
              <g
                stroke="currentColor"
                strokeDasharray={dashes[index]}
                strokeWidth={triads ? 2.6 : 2}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                {groups.map((group) => {
                  const lines = segments(group, member.scores)
                  return lines.length === group.length
                    ? (
                      <polygon
                        key={group[0]}
                        points={group.map(point).join(' ')}
                        fill="currentColor"
                        fillOpacity={series.length > 3 ? 0 : 0.06}
                      />
                    )
                    : lines.map(([a, b]) => <polyline key={a} points={point(a) + ' ' + point(b)} />)
                })}
              </g>
              {codes.map((code) => {
                const value = score(member, code)
                return value === undefined ? null : <Dot key={code} index={index} {...at(code, value)} />
              })}
            </g>
          )
        })}
        {codes.map((code, i) => {
          const { x, y } = at(code, triads ? 115 : 119)
          return (
            <g
              className="team-axis"
              role="button"
              key={code}
              data-axis={code}
              tabIndex={active === code ? 0 : -1}
              aria-label={caption(code)}
              aria-pressed={active === code}
              onClick={() => onSelect(code)}
              onKeyDown={(event) => {
                const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelect(code)
                } else if (['ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
                  event.preventDefault()
                  const next = event.key === 'Home'
                    ? codes[0]
                    : event.key === 'End'
                    ? codes[codes.length - 1]
                    : codes[(i + step + codes.length) % codes.length]
                  onSelect(next)
                  event.currentTarget.ownerSVGElement?.querySelector<SVGGElement>(`[data-axis="${next}"]`)?.focus()
                }
              }}
            >
              {/* Зоны выбора идут вдоль лучей и не перекрывают соседние подписи. */}
              <path
                transform={`rotate(${i * 360 / codes.length} 180 180)`}
                fill="transparent"
                d={triads ? 'M148 0h64v100h-64Z' : 'M159 0h42l-12 101h-18Z'}
              />
              <rect x={x - 17} y={y - 11} width="34" height="22" rx="6" />
              <text x={x} y={y + 4} textAnchor="middle">{label(code)}</text>
            </g>
          )
        })}
      </svg>
      <select
        className="hz-field"
        aria-label={tr('Шкала', 'Scale') + ' · ' + title}
        value={active}
        onChange={(event) => onSelect(event.target.value as Code)}
      >
        {codes.map((code) => <option key={code} value={code}>{caption(code)}</option>)}
      </select>
      {/* Радар всегда отражает общий выбор. Повторно зачитывать те же баллы на триадах не нужно. */}
      <div className="team-readout" aria-live={triads ? 'off' : 'polite'} aria-atomic="true">
        <dl>
          {series.map(({ member, index }) => {
            const value = score(member, active)
            return (
              <div key={member.id} className={colors[index]}>
                <dt>
                  <TeamMarker index={index} />
                  <bdi>{member.name}</bdi>
                </dt>
                <dd className={value === undefined ? 'hz-note' : 'hz-score'}>
                  {value === undefined ? tr('Нет данных', 'No data') : formatProfilePercent(value, lang)}
                </dd>
              </div>
            )
          })}
        </dl>
        <p className="hz-note">
          <strong>{caption(active)}.</strong> {t(getProfileDefinitionKey(active))}
        </p>
      </div>
    </article>
  )
}

export function TeamCharts({ members, pair, indices, ...props }: Props & {
  pair?: { left: TeamMember; right: TeamMember }
  indices?: number[]
}) {
  const { tr, lang } = useCopy()
  // Индекс фиксируем до фильтрации, чтобы рисунок линии и метка следовали за человеком.
  const [highlight, setHighlight] = useState<string>()
  const marked = !pair && members.some(({ id }) => id === highlight) ? highlight : undefined
  const series = members.map((member, index) => ({
    member,
    index: indices?.[index] ?? index,
    dimmed: !!marked && member.id !== marked,
  }))
    .filter(({ member }) => !pair || member.id === pair.left.id || member.id === pair.right.id)
  const all = tr('Все значения', 'All values')
  return (
    <div className="team-charts" data-horizon="auto">
      <div className="hz-row team-key">
        {series.map(({ member, index }) => (
          pair
            ? (
              <span key={member.id} className={colors[index]}>
                <TeamMarker index={index} />
                <bdi>{member.name}</bdi>
              </span>
            )
            : (
              <button
                key={member.id}
                type="button"
                aria-pressed={member.id === marked}
                className={colors[index]}
                onClick={() => setHighlight(member.id === marked ? undefined : member.id)}
              >
                <TeamMarker index={index} />
                <bdi>{member.name}</bdi>
              </button>
            )
        ))}
      </div>
      <p className="hz-note">
        {!pair && tr(
          'Нажмите на имя, чтобы выделить линию на обоих графиках. Повторное нажатие вернёт все линии. ',
          'Select a name to highlight one line on both charts. Select it again to restore all lines. ',
        )}
        {tr(
          'Выберите ось на рисунке или шкалу из списка. Разрыв означает, что данных нет. Площадь пересечения не измеряет совместимость.',
          'Pick an axis on the chart or a scale from the list. A gap means there is no data. Overlap does not measure compatibility.',
        )}
      </p>
      <div className="team-plots">
        <Plot {...props} series={series} triads={false} />
        <Plot {...props} series={series} triads />
      </div>
      <p className="hz-note">
        {tr(
          'ANT на радаре и PSY в тёмной триаде показывают один и тот же балл.',
          'ANT on the radar and PSY in the dark triad show the same score.',
        )}
      </p>
      <details>
        <summary>{all} · {radar.length}</summary>
        <div className="team-table" role="region" aria-label={all} tabIndex={0}>
          <table
            aria-label={all}
            style={{ minWidth: series.length > 3 ? `${7 + series.length * 4.75}rem` : undefined }}
          >
            <thead>
              <tr>
                <th scope="col">{tr('Шкала', 'Scale')}</th>
                {series.map(({ member: m, index }) => (
                  <th key={m.id} className={colors[index]} scope="col">
                    <TeamMarker index={index} />
                    <bdi>{m.name}</bdi>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {radar.map((code) => (
                <tr key={code}>
                  <th scope="row">
                    {code}
                    <span>{scaleName(code, false, lang)}</span>
                  </th>
                  {series.map(({ member: m, index }) => {
                    const value = score(m, code)
                    return (
                      <td
                        key={m.id}
                        className={colors[index]}
                        aria-label={value === undefined ? tr('Нет данных', 'No data') : undefined}
                      >
                        {value === undefined ? '—' : formatProfilePercent(value, lang)}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
