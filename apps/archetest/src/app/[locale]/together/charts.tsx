'use client'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { getScaleDisplayCode, getScaleName, type PersonalityTypeCode as Code } from '../_data/personality-types'
import { formatProfilePercent, getProfileDefinitionKey } from '../_lib/profile-sections'
import type { Insight } from './interactions'
import type { Point } from './model'
import { axes, coordinates, dark, light, type Mode, segments } from './overlay'
import { Title, useCopy } from './ui'

type Data = {
  mine: Point[]
  other: Point[]
  host: boolean
  name: string
  focus?: Insight
  insights?: Insight[]
  onSelect?: (item: Insight) => void
  onReturn?: () => void
}
function Chart({ mine, other, host, name, triads, focus, insights, onSelect }: Data & { triads: boolean }) {
  const { lang, tr } = useCopy()
  const t = useTranslations('profileSections')
  const highlighted = focus
    ? [focus.left.code, focus.right.code, focus.extraLeft?.code, focus.extraRight?.code].filter((c): c is Code => !!c)
    : []
  const character = axes('character')
  const [mode, setMode] = useState<Mode>(() =>
    triads
      ? 'both'
      : highlighted.some((c) => !character.includes(c))
          || ![...mine, ...other].some(({ code }) => character.includes(code))
      ? 'all'
      : 'character'
  )
  const [picked, pick] = useState<Code | undefined>(() => highlighted.find((c) => axes(mode).includes(c)))
  const fullRadar = mode === 'all'
  const codes = axes(mode)
  const groups = mode === 'both' ? [light, dark] : [codes]
  const label = (c: Code) => getScaleDisplayCode(c, { triadAlias: triads })
  const full = (c: Code) =>
    getScaleName(c, triads ? { audience: 'construct', triadAlias: true } : { audience: 'user' }, lang === 'ru')
  const at = (code: Code, value: number) => coordinates(code, codes, triads, value)
  const radius = (value: number) => 180 - at(codes[0], value).y
  const xy = (code: Code, value: number) => {
    const { x, y } = at(code, value)
    return x + ',' + y
  }
  const value = (rows: Point[], c: Code) => rows.find((p) => p.code === c)?.score
  const fmt = (rows: Point[], c: Code) => {
    const v = value(rows, c)
    return v === undefined ? '—' : formatProfilePercent(v, lang)
  }
  const delta = (c: Code) => Math.abs((value(mine, c) ?? NaN) - (value(other, c) ?? NaN))
  const common = codes.filter((c) => Number.isFinite(delta(c))).sort((a, b) => delta(b) - delta(a))
  const active = picked && codes.includes(picked)
    ? picked
    : common[0] ?? codes.find((c) => value(mine, c) !== undefined || value(other, c) !== undefined) ?? codes[0]
  const related =
    insights?.filter((item) =>
      [item.left, item.right, item.extraLeft, item.extraRight].some((point) => point?.code === active)
    ) ?? []
  const linked = focus && related.includes(focus) ? focus : related[0]
  const options: Mode[] = triads ? ['both', 'light', 'dark'] : ['character', 'all']
  const labels = {
    both: tr('Обе', 'Both'),
    light: tr('Светлая', 'Light'),
    dark: tr('Тёмная', 'Dark'),
    character: tr('Характер', 'Character'),
    all: tr('Весь профиль', 'Full profile'),
  }
  const title = triads ? tr('Триады', 'Triads') : tr('Радар', 'Radar')
  const you = tr('Вы', 'You')
  const people = [
    { points: host ? mine : other, who: host ? you : name, color: 'hz-self' },
    { points: host ? other : mine, who: host ? name : you, color: 'hz-peer' },
  ]
  const noData = tr('Нет данных', 'No data')
  return (
    <div className="pair-plot">
      <div role="group" aria-label={title} className="hz-row pair-filter">
        {options.map((m) => (
          <button
            type="button"
            className="hz-chip"
            key={m}
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m)
              pick(undefined)
            }}
          >
            {labels[m]}
          </button>
        ))}
      </div>
      <div className="hz-row pair-legend">
        {people.map(({ who, color }) => <span key={color} className={`hz-series ${color}`}>{who}</span>)}
        <span className="hz-note">0–100%</span>
      </div>
      {fullRadar && (
        <details>
          <summary>
            <strong>{tr('Шкала радара', 'Radar scale')}</strong> · {label(active)}
          </summary>
          <ul className="pair-scale-options">
            {codes.map((c) => (
              <li key={c}>
                <button
                  type="button"
                  aria-pressed={c === active}
                  onClick={(event) => {
                    pick(c)
                    const details = event.currentTarget.closest('details')
                    if (details) { details.open = false }
                    details?.querySelector('summary')?.focus()
                  }}
                >
                  {label(c)} · {full(c)}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className={fullRadar ? 'pair-drawing pair-full' : 'pair-drawing'}>
        <svg viewBox="0 0 360 360" width="100%" role="group" aria-label={title}>
          <g stroke="currentColor" fill="none" opacity=".21">
            {[25, 50, 75, 100].map((n) =>
              triads
                ? groups.map((g) => <polygon key={n + g[0]} points={g.map((c) => xy(c, n)).join(' ')} />)
                : <circle key={n} cx="180" cy="180" r={radius(n)} />
            )}
            {!triads && <circle cx="180" cy="180" r={radius(104)} strokeDasharray="0.8 5.3" strokeWidth="3" />}
          </g>
          {codes.map((c) => (
            <line
              key={c}
              x1="180"
              y1="180"
              x2={at(c, 100).x}
              y2={at(c, 100).y}
              stroke="currentColor"
              strokeWidth={active === c || highlighted.includes(c) ? 2 : 1}
              opacity={active === c || highlighted.includes(c) ? .7 : .16}
            />
          ))}
          {people.map(({ points, color }, i) => (
            <g key={i} className={color}>
              {groups.map((g) => {
                const edges = segments(g, points)
                return (
                  <g key={g[0]}>
                    {edges.length === g.length && (
                      <polygon
                        fill="currentColor"
                        opacity=".095"
                        points={g.map((c) => xy(c, value(points, c)!)).join(' ')}
                      />
                    )}
                    {edges.map(([a, b]) => (
                      <polyline
                        key={a}
                        points={xy(a, value(points, a)!) + ' ' + xy(b, value(points, b)!)}
                        stroke="currentColor"
                        strokeWidth={fullRadar ? 1.8 : 2.6}
                        fill="none"
                        strokeDasharray={i ? '6 4' : undefined}
                      />
                    ))}
                  </g>
                )
              })}
              {codes.map((c) => {
                const score = value(points, c)
                if (score === undefined) { return null }
                const { x, y } = at(c, score)
                return i
                  ? (
                    <rect
                      key={c}
                      transform={`rotate(45 ${x} ${y})`}
                      x={x - (fullRadar ? 3 : 5)}
                      y={y - (fullRadar ? 3 : 5)}
                      width={fullRadar ? 6 : 10}
                      height={fullRadar ? 6 : 10}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={fullRadar ? 1.8 : 2.5}
                    />
                  )
                  : <circle key={c} cx={x} cy={y} r={fullRadar ? 2.6 : 4} fill="currentColor" />
              })}
            </g>
          ))}
          {codes.map((c) => {
            const { x, y } = at(c, fullRadar ? 119 : 116)
            const mark = (
              <>
                <rect
                  x={x - (fullRadar ? 17 : 22)}
                  y={y - (fullRadar ? 10 : 22)}
                  width={fullRadar ? 34 : 44}
                  height={fullRadar ? 20 : 44}
                  rx="6"
                  fill="currentColor"
                  opacity={c === active ? .12 : highlighted.includes(c) ? .08 : 0}
                />
                <text
                  x={x}
                  y={y + (fullRadar ? 4 : 5)}
                  textAnchor="middle"
                  fill={active === c ? 'var(--hz-self)' : 'currentColor'}
                >
                  {label(c)}
                </text>
              </>
            )
            // На полном радаре шкалы выбираются через список, чтобы области нажатия не пересекались.
            if (fullRadar) {
              return <g key={c} className={active === c ? 'pair-active' : 'pair-label'} aria-hidden="true">{mark}</g>
            }
            return (
              <g
                key={c}
                role="button"
                tabIndex={active === c ? 0 : -1}
                data-axis={c}
                aria-label={label(c) + ' · ' + full(c)}
                aria-pressed={active === c}
                className="pair-axis"
                onClick={() => pick(c)}
                onKeyDown={(e) => {
                  if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
                    e.preventDefault()
                    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
                    const index = e.key === 'Home'
                      ? 0
                      : e.key === 'End'
                      ? codes.length - 1
                      : (codes.indexOf(c) + step + codes.length) % codes.length
                    const next = codes[index]
                    pick(next)
                    e.currentTarget.ownerSVGElement?.querySelector<SVGGElement>('[data-axis="' + next + '"]')?.focus()
                  }
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    pick(c)
                  }
                }}
              >
                {mark}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="hz-panel pair-selection" aria-live="polite">
        <div className="hz-row pair-heading">
          <div>
            <p className="hz-kicker">{label(active)} · {labels[mode]}</p>
            <Title level={3}>{full(active)}</Title>
          </div>
          <div className="hz-row pair-scores">
            {people.map(({ who, points, color }) => (
              <div key={color} className={color}>
                <span className={value(points, active) === undefined ? 'hz-note' : 'hz-score'}>
                  {value(points, active) === undefined ? noData : fmt(points, active)}
                </span>
                <span>{who}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="hz-copy">{t(getProfileDefinitionKey(active))}</p>
        {linked && (
          <div>
            <p className="hz-note">{linked.risk}</p>
            <button type="button" className="hz-link" onClick={() => onSelect?.(linked)}>{linked.title} →</button>
          </div>
        )}
        {!linked && Number.isFinite(delta(active)) && (
          <p className="hz-note">
            {tr('Разница в баллах', 'Score gap')} · {Number(delta(active).toFixed(1)).toLocaleString(lang)}{' '}
            {tr('из 100', 'out of 100')}
          </p>
        )}
      </div>
      {common.length > 1 && delta(common[0]) > delta(common[common.length - 1]) && (
        <div>
          {[common[0], common[common.length - 1]].map((code, i) => (
            <button
              type="button"
              className="pair-extreme"
              key={code}
              onClick={() => pick(code)}
            >
              {i ? tr('Ближе всего', 'Closest scores') : tr('Больше всего различаются', 'Largest difference')} ·{' '}
              <u>{full(code)}</u> ·{' '}
              <span className="hz-score">
                <span className="hz-self">{fmt(people[0].points, code)}</span> /{' '}
                <span className="hz-peer">{fmt(people[1].points, code)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      {common.length < codes.length && (
        <p className="hz-note">
          {tr('Разрыв и прочерк означают, что пока мало ответов.', 'A gap or dash means there are too few answers.')}
        </p>
      )}
      <details>
        <summary>{tr('Все значения', 'All values')} · {codes.length}</summary>
        <table className="pair-values">
          <thead>
            <tr>
              <th scope="col">{title}</th>
              {people.map(({ who, color }) => <th key={color} scope="col" className={color}>{who}</th>)}
            </tr>
          </thead>
          <tbody>
            {codes.map((c) => (
              <tr key={c}>
                <th scope="row">{label(c)} · {full(c)}</th>
                {people.map(({ points, color }) => (
                  <td className={color} key={color} aria-label={value(points, c) === undefined ? noData : undefined}>
                    {fmt(points, c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}

export function Charts(data: Data) {
  const { tr } = useCopy()
  // Держим оба графика в дереве, чтобы при переключении не терять фильтры и выбранные шкалы.
  const [triads, setTriads] = useState(() => {
    const codes = data.focus
      ? [data.focus.left.code, data.focus.right.code]
      : [...data.mine, ...data.other].map(({ code }) => code)
    return codes.length > 0 && codes.every((code) => axes('both').includes(code))
      && codes.some((code) => !axes('character').includes(code))
  })
  return (
    <section id="charts" className="pair-stack" tabIndex={-1}>
      {data.onReturn && (
        <div>
          <button type="button" className="hz-link" onClick={data.onReturn}>
            {tr('Вернуться к примеру', 'Back to the example')} ↓
          </button>
        </div>
      )}
      <div className="hz-row pair-heading">
        <Title>{tr('Профили рядом', 'Profiles side by side')}</Title>
        <div className="hz-row" role="group" aria-label={tr('Вид графика', 'Chart type')}>
          <button type="button" className="hz-chip" aria-pressed={!triads} onClick={() => setTriads(false)}>
            {tr('Радар', 'Radar')}
          </button>
          <button type="button" className="hz-chip" aria-pressed={triads} onClick={() => setTriads(true)}>
            {tr('Триады', 'Triads')}
          </button>
        </div>
      </div>
      <div hidden={triads}>
        <Chart {...data} triads={false} />
      </div>
      <div hidden={!triads}>
        <Chart {...data} triads />
      </div>
      <p className="hz-note">
        {tr(
          'Выберите ось на графике или шкалу из списка в полном профиле. Чем дальше точка от центра, тем выше балл. Баллы описывают ваши ответы и не предсказывают отношения.',
          'Pick an axis on the chart or choose a scale from the full profile list. A point farther from the centre means a higher score. Scores describe your answers and cannot predict a relationship.',
        )}
      </p>
      <p className="hz-note">
        {tr(
          'ANT на радаре и PSY в тёмной триаде — один показатель. NAR тоже повторяется. SAD и MAS видны в полном профиле.',
          'ANT on the radar and PSY in the dark triad share one score. NAR also appears twice. See SAD and MAS in the full profile.',
        )}
      </p>
    </section>
  )
}
