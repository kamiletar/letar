import { LuArrowDown } from 'react-icons/lu'
import { getScaleName } from '../_data/personality-types'
import { formatProfilePercent } from '../_lib/profile-sections'
import type { Point } from './model'
import { axes } from './overlay'
import type { TeamMember } from './team-analysis'
import { TeamMarker } from './team-charts'
import type { TeamPattern } from './team-patterns'
import { useCopy } from './ui'

const triads = axes('both')

interface Props {
  members: TeamMember[]
  patterns: TeamPattern[]
  choice?: Point['code']
  choose: (code: Point['code']) => void
  onChart: (button: HTMLButtonElement, point: Point, onlyPair: boolean, target: string) => void
}

export function TeamObservations({ members, patterns, choice, choose, onChart }: Props) {
  const { lang, tr } = useCopy()
  const current = patterns.find(({ code }) => code === choice) ?? patterns[0]
  if (!current) {
    return (
      <p className="hz-copy team-quiet">
        {tr(
          'На доступных шкалах пока не видно ни общей опоры, ни двух групп с заметной разницей. Пропущенные измерения в расчёт не входят.',
          'The available scores do not yet show a common strength or two distinct groups. Missing scores are left out.',
        )}
      </p>
    )
  }
  const { code, coverage, scores, kind, plus, risk, basis, alternative, step } = current
  const isTriad = triads.includes(code)
  const label = getScaleName(
    code,
    isTriad ? { audience: 'construct', triadAlias: true } : { audience: 'user' },
    lang === 'ru',
  )
  return (
    <div className="team-patterns">
      <h2 className="hz-chapter">{tr('Сильные стороны и слепые зоны', 'Strengths and blind spots')}</h2>
      {patterns.length > 3 && (
        <label className="hz-note">
          {tr('Наблюдения', 'Observations')} · {patterns.length}
          <select
            className="hz-field"
            value={current.code}
            onChange={(event) => choose(patterns[event.currentTarget.selectedIndex].code)}
          >
            {patterns.map((p) => <option key={p.code} value={p.code}>{p.title}</option>)}
          </select>
        </label>
      )}
      {patterns.length > 1 && patterns.length <= 3 && (
        <div className="hz-row" role="group" aria-label={tr('Наблюдения', 'Observations')}>
          {patterns.map((p) => (
            <button
              type="button"
              key={p.code}
              className="hz-chip"
              aria-pressed={p === current}
              onClick={() => choose(p.code)}
            >
              {p.title}
            </button>
          ))}
        </div>
      )}
      <div className="hz-spread team-common">
        <div aria-live="polite">
          <p className="hz-kicker">
            {kind === 'split'
              ? tr('Два подхода', 'Two approaches')
              : kind === 'varied'
              ? tr('Заметный разброс', 'A wide range')
              : tr('Что нас объединяет', 'Common ground')}
          </p>
          <h3 className="hz-title">{current.title}</h3>
          <p className="hz-copy">{plus}</p>
          <h4>{tr('Что можем упустить', 'What we might miss')}</h4>
          <p className="hz-copy">{risk}</p>
          <h4>{tr('Что попробовать', 'Try this')}</h4>
          <p className="hz-copy">{step}</p>
        </div>
        <div className="team-evidence">
          <h4>{label}</h4>
          <p className="hz-note">
            {tr('Есть данные у ', 'Scores available for ')}
            {coverage.measured}
            {tr(' из ', ' of ')}
            {coverage.total}
            {' · '}
            {formatProfilePercent(current.min, lang)}
            {current.min !== current.max && ' – ' + formatProfilePercent(current.max, lang)}
            {coverage.measured < coverage.total
              && tr('. Вывод касается только этой части команды.', '. This applies only to that part of the team.')}
          </p>
          <ul>
            {members.map(({ id, name }, i) => {
              const score = scores[i]
              return (
                <li key={id}>
                  <TeamMarker index={i} />
                  <bdi>{name}</bdi>
                  <span className="team-track" aria-hidden="true">
                    {score !== null && <span style={{ width: score + '%' }} />}
                  </span>
                  <span>{score === null ? tr('Нет данных', 'No data') : formatProfilePercent(score, lang)}</span>
                </li>
              )
            })}
          </ul>
          <p className="hz-note">{basis}</p>
          <button
            type="button"
            className="hz-link"
            onClick={(e) => onChart(e.currentTarget, current.points[0], false, isTriad ? 'team-triads' : 'team-charts')}
          >
            {isTriad ? tr('На триадах', 'On the triads') : tr('На радаре', 'On the radar')}
            <LuArrowDown aria-hidden />
          </button>
          <p className="hz-note">
            <strong>{tr('Другое объяснение', 'Another explanation')}</strong> · {alternative}
          </p>
        </div>
      </div>
    </div>
  )
}
