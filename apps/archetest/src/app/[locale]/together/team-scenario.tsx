import { useState } from 'react'
import { LuArrowDown, LuCheck, LuPlus } from 'react-icons/lu'
import { getScaleName } from '../_data/personality-types'
import { formatProfilePercent } from '../_lib/profile-sections'
import type { Point } from './model'
import { axes } from './overlay'
import type { TeamMember } from './team-analysis'
import { TeamCharts, TeamMarker } from './team-charts'
import { type TeamDelta, teamDelta } from './team-delta'
import { sameTeam } from './team-picker'
import { type ScenarioRole, teamRole } from './team-role'
import { maxContacts, minContacts, validTeam } from './team-size'
import { teamStories } from './team-stories'
import { useCopy } from './ui'
import './team-scenario.css'

type Code = Point['code']
type Person = Pick<TeamMember, 'id' | 'name'>
export type Scenario = { mode: 'group' | ScenarioRole; group: string[]; pair: [string, string] }
interface Props {
  choices: Person[]
  original: TeamMember[]
  profiles: TeamMember[]
  scenario: Scenario
  change: (next: Scenario) => void
}
const triads = axes('both')
function scale(code: Code, lang: string) {
  return getScaleName(
    code,
    triads.includes(code) ? { audience: 'construct', triadAlias: true } : { audience: 'user' },
    lang === 'ru',
  )
}

// В обоих вариантах общие участники сохраняют цвет и маркер исходной команды.
function markers(original: TeamMember[], next: TeamMember[]) {
  const slots = next.map((member) => original.indexOf(member))
  const free = Array.from({ length: maxContacts + 1 }, (_, i) => i).filter((i) => !slots.includes(i))
  return slots.map((slot) => slot < 0 ? free.shift()! : slot)
}

function GroupPicker({ choices, original, scenario, change }: Props) {
  const { tr } = useCopy()
  const { group } = scenario
  const [filter, setFilter] = useState('')
  const base = original.slice(1).map(({ id }) => id)
  const full = group.length === maxContacts
  const visible = choices.filter(({ id, name }) =>
    group.includes(id) || name.toLowerCase().includes(filter.trim().toLowerCase())
  )
  return (
    <div className="scenario-picker">
      <div className="contact-between">
        <p className="hz-note">
          {tr('Участников с вами', 'Team size including you')} · {group.length + 1} / {maxContacts + 1}
        </p>
        {!sameTeam(group, base)
          && (
            <button
              type="button"
              className="hz-link"
              onClick={() => {
                setFilter('')
                change({ ...scenario, group: base })
              }}
            >
              {tr('Вернуть исходный состав', 'Reset team')}
            </button>
          )}
      </div>
      {choices.length > 10 && (
        <input
          type="search"
          className="hz-field"
          aria-label={tr('Найти контакт', 'Find a contact')}
          placeholder={tr('Найти контакт', 'Find a contact')}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      )}
      <div className="hz-row" role="group" aria-label={tr('Состав для сравнения', 'Proposed team')}>
        {visible.map(({ id, name }) => {
          const active = group.includes(id)
          return (
            <button
              type="button"
              className="hz-chip"
              key={id}
              aria-pressed={active}
              disabled={!active && full}
              onClick={() => {
                const next = active
                  ? group.filter((other) => other !== id)
                  : [...group, id]
                const removed = base.filter((id) => !next.includes(id))
                const added = next.filter((id) => !base.includes(id))
                change({
                  ...scenario,
                  group: next,
                  pair: removed.length === 1 && added.length === 1 ? [removed[0], added[0]] : scenario.pair,
                })
              }}
            >
              {active ? <LuCheck aria-hidden /> : <LuPlus aria-hidden />}
              <bdi>{name}</bdi>
            </button>
          )
        })}
      </div>
      {filter && visible.length === group.length && (
        <p className="hz-note">{tr('Других совпадений нет.', 'No other matches.')}</p>
      )}
      <p className="hz-note">
        {!validTeam(group)
          ? tr(
            'Выберите хотя бы два контакта. Вы уже в составе.',
            'Choose at least two contacts. You’re already included.',
          )
          : full && choices.length > group.length
          ? tr(
            'Чтобы добавить кого-то ещё, сначала освободите место.',
            'Remove someone first to make room for another contact.',
          )
          : tr('Нажмите на имя, чтобы добавить или убрать участника.', 'Select a name to add or remove someone.')}
      </p>
    </div>
  )
}

function PairPicker({ choices, scenario, change }: Props) {
  const { tr } = useCopy()
  if (choices.length === minContacts) {
    return (
      <p className="hz-copy">
        <bdi>{choices[0].name}</bdi> {tr('и', 'and')} <bdi>{choices[1].name}</bdi>
      </p>
    )
  }
  return (
    <div className="scenario-grid">
      {scenario.pair.map((value, i) => (
        <label key={i} className="hz-note">
          {i === 0 ? tr('Первый вариант', 'First option') : tr('Второй вариант', 'Second option')}
          <select
            className="hz-field"
            value={value}
            onChange={(event) => {
              const id = event.target.value
              const pair: [string, string] = [...scenario.pair]
              if (pair[1 - i] === id) { pair[1 - i] = value }
              pair[i] = id
              change({ ...scenario, pair })
            }}
          >
            {choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.name}</option>)}
          </select>
        </label>
      ))}
    </div>
  )
}

function Range({ item, title, people, indices, code }: {
  item: TeamDelta['before']
  title: string
  people: TeamMember[]
  indices: number[]
  code: Code
}) {
  const { tr, lang } = useCopy()
  const { min, max, pattern } = item
  const percent = (n: number) => formatProfilePercent(n, lang)
  const missing = tr('Нет данных', 'No data')
  return (
    <div className="scenario-range">
      <p className="hz-note">
        {title} · {tr('данные у ', 'scores for ')}
        {item.measured}
        {tr(' из ', ' of ')}
        {item.total}
      </p>
      <h3 className="hz-title">
        {min === null ? missing : min === max ? percent(min) : percent(min) + ' – ' + percent(max)}
      </h3>
      <div className="scenario-track" aria-hidden="true">
        {min !== null && <span style={{ left: min + '%', width: (max - min) + '%' }} />}
      </div>
      {pattern && (
        <p>
          <strong>{pattern.title}</strong>
        </p>
      )}
      <dl>
        {people.map(({ id, name, scores }, i) => {
          const v = scores.find((p) => p.code === code)?.score
          return (
            <div key={id}>
              <dt>
                <TeamMarker index={indices[i]} />
                <bdi>{name}</bdi>
              </dt>
              <dd>{v === undefined ? missing : percent(v)}</dd>
            </div>
          )
        })}
      </dl>
      {pattern && <p className="hz-note">{pattern.basis}</p>}
    </div>
  )
}

function GroupResult({ original, next, rows, current, select, indices }: {
  original: TeamMember[]
  next: TeamMember[]
  rows: TeamDelta[]
  current: TeamDelta
  select: (code: Code) => void
  indices: number[]
}) {
  const { tr, lang } = useCopy()
  const pattern = current.kind === 'coverage' ? undefined : current.after.pattern
  // Один размах не доказывает наличие подгрупп. Предлагаем только пример действия по этой шкале.
  const example = current.kind === 'range' && !pattern
    ? teamStories.find((story) => story.code === current.code)
    : undefined
  const language = lang === 'ru' ? 0 : 1
  const changed = rows.filter((row) => row.kind === 'pattern' || row.kind === 'range').length
  return (
    <div className="scenario-result">
      <label className="hz-note">
        {tr('Заметные изменения по шкалам', 'Scales with notable changes')} · {changed}
        <select
          className="hz-field"
          aria-label={tr('Сравнить по шкале', 'Compare by scale')}
          value={current.code}
          onChange={(event) => select(rows[event.currentTarget.selectedIndex].code)}
        >
          {rows.map(({ code, kind }) => (
            <option value={code} key={code}>
              {scale(code, lang)} · {kind === 'pattern'
                ? tr('изменился вывод', 'different pattern')
                : kind === 'range'
                ? tr('разброс', 'range')
                : kind === 'coverage'
                ? tr('есть пропуски', 'missing scores')
                : tr('близкие значения', 'similar range')}
            </option>
          ))}
        </select>
      </label>
      <p className="hz-copy" aria-live="polite">{current.explanation}</p>
      <div className="scenario-grid">
        <Range
          title={tr('Исходный состав', 'Original team')}
          item={current.before}
          people={original}
          indices={original.map((_, i) => i)}
          code={current.code}
        />
        <Range
          title={tr('Вариант', 'Proposed team')}
          item={current.after}
          people={next}
          indices={indices}
          code={current.code}
        />
      </div>
      {example && (
        <div className="scenario-step">
          <h3 className="hz-title">{example.title[language]}</h3>
          <p>{example.action[language]}</p>
          <p className="hz-copy">
            <strong>{tr('Пример фразы', 'For example')}</strong> · {example.phrase[language]}
          </p>
        </div>
      )}
      {current.kind === 'pattern' && !pattern && current.before.pattern
        && (
          <div className="scenario-step">
            <h3 className="hz-title">{tr('Что стоит перепроверить', 'What to revisit')}</h3>
            <p>
              {tr(
                'Попробуйте прежнюю договорённость на одной задаче и обсудите, подходит ли она всем.',
                'Try your previous agreement on one task and check whether it works for everyone.',
              )}
            </p>
            <p>{current.before.pattern.step}</p>
          </div>
        )}
      {pattern && (
        <div className="scenario-step">
          <h3 className="hz-title">{tr('В новом составе', 'In the proposed team')}</h3>
          <p>{pattern.plus}</p>
          <p>
            <strong>{tr('Риск. ', 'Risk. ')}</strong>
            {pattern.risk}
          </p>
          <p>
            <strong>{tr('Попробуйте. ', 'Try this. ')}</strong>
            {pattern.step}
          </p>
        </div>
      )}
    </div>
  )
}

function PairResult(
  { people, mode, select }: { people: TeamMember[]; mode: ScenarioRole; select: (code: Code) => void },
) {
  const { tr, lang } = useCopy()
  const [self, ...peers] = people
  const readings = peers.map((peer) => teamRole(self, peer, mode, lang))
  const [left, right] = readings
  const shared = !!left && !!right && left.title === right.title && left.mine === right.mine
    && left.peer === right.peer && left.plus === right.plus && left.risk === right.risk
  return (
    <div className="scenario-result">
      <p className="hz-note" aria-live="polite">
        {shared
          ? tr('Для обеих пар подходит один и тот же первый шаг.', 'Both pairs can try the same first step.')
          : left && right
          ? tr(
            'Смена коллеги может изменить первый шаг. Сравните, о чём договориться в каждой паре.',
            'A change of colleague can change the first step. Compare what to agree on in each pair.',
          )
          : tr(
            'Для вывода о различиях нужны данные обеих пар.',
            'Comparing the options requires evidence for both pairs.',
          )}
      </p>
      <div className={shared ? '' : 'scenario-grid'}>
        {(shared ? peers.slice(0, 1) : peers).map((peer, i) => {
          const item = readings[i]
          const evidence = item
            ? [{ person: self, point: item.selfPoint }, { person: peer, point: item.peerPoint }]
            : []
          if (shared && right) {
            if (item?.selfPoint.code !== right.selfPoint.code) {
              evidence.push({ person: self, point: right.selfPoint })
            }
            evidence.push({ person: peers[1], point: right.peerPoint })
          }
          return (
            <section key={peer.id} className="scenario-reading">
              <h2 className="hz-title">
                {shared ? item?.title : (
                  <>
                    <bdi>{self.name}</bdi> {tr('и', 'and')} <bdi>{peer.name}</bdi>
                  </>
                )}
              </h2>
              {item
                ? (
                  <>
                    {!shared && <h3>{item.title}</h3>}
                    <p>{item.plus}</p>
                    <p>
                      <strong>{tr('Риск. ', 'Risk. ')}</strong>
                      {item.risk}
                    </p>
                    <h3>{tr('Ваш шаг', 'Your step')}</h3>
                    <p>{item.mine}</p>
                    <h3>
                      {mode === 'manager'
                        ? tr('Шаг руководителя', 'Manager’s step')
                        : mode === 'mentor'
                        ? tr('Шаг наставника', 'Mentor’s step')
                        : tr('Шаг напарника', 'Partner’s step')}
                    </h3>
                    <p>{item.peer}</p>
                    <div>
                      {evidence.map(({ person, point: { code, score } }) => (
                        <button
                          key={person.id + code}
                          type="button"
                          className="hz-link"
                          onClick={() => {
                            select(code)
                            goToCharts(code)
                          }}
                        >
                          <span>
                            <bdi>{person.name}</bdi> · {scale(code, lang)} · {formatProfilePercent(score, lang)}
                          </span>
                          <LuArrowDown aria-hidden />
                        </button>
                      ))}
                    </div>
                  </>
                )
                : (
                  <p>
                    {tr(
                      'Для этой пары пока мало данных о совместной работе.',
                      'There is too little evidence for a work scenario for this pair.',
                    )}
                  </p>
                )}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function goToCharts(code?: Code) {
  const target = document.getElementById(code && triads.includes(code) ? 'team-triads' : 'team-charts')
  target?.focus({ preventScroll: true })
  target?.scrollIntoView({ block: 'start' })
}

export function TeamScenario(props: Props) {
  const { original, profiles, scenario, change, choices } = props
  const { lang, tr } = useCopy()
  const [axis, select] = useState<Code>()
  const [before, showBefore] = useState(false)
  const { mode, group, pair } = scenario
  const isGroup = mode === 'group'
  const modes: Record<Scenario['mode'], string> = {
    group: tr('Состав проекта', 'Project team'),
    partner: tr('Напарник', 'Partner'),
    mentor: tr('Наставник', 'Mentor'),
    manager: tr('Руководитель', 'Manager'),
  }
  const picked = isGroup ? group : pair
  const next = [original[0], ...picked.flatMap((id) => profiles.filter((m) => m.id === id))]
  const waiting = validTeam(picked) && next.length !== picked.length + 1
  const different = !isGroup || !sameTeam(group, original.slice(1).map(({ id }) => id))
  const ready = different && validTeam(picked) && !waiting
  const rows = ready && isGroup ? teamDelta(original, next, lang) : []
  const current = axis
    ? rows.find((item) => item.code === axis)
    : rows.find((item) => item.kind === 'pattern' || item.kind === 'range')
      ?? rows.find((item) => item.kind === 'same' && item.after.pattern)
      ?? rows.find((item) => item.kind === 'same') ?? rows[0]
  const indices = markers(original, next)
  const chart = ready && (!isGroup || !before) ? next : original
  const hasChart = !waiting && (chart.some(({ scores }) => scores.length) || (ready && isGroup && rows.length > 0))
  const title = tr('Что изменится в работе', 'What changes at work')
  const graphs = tr('Радар и триады', 'Radar and triads')
  return (
    <section className="team-scenario" aria-label={title}>
      <div className="contact-between">
        <h1 id="scenario-title" tabIndex={-1} className="hz-chapter">{title}</h1>
        {hasChart && (
          <button type="button" className="hz-link" onClick={() => goToCharts()}>
            {graphs}
            <LuArrowDown aria-hidden />
          </button>
        )}
      </div>
      <p className="hz-note">
        {tr(
          'Сравнение видите только вы. Состав и связи сохранятся как есть, уведомлений не будет.',
          'Only you can see this comparison. Teams and contacts stay the same. Nobody gets notified.',
        )}
      </p>
      <div className="hz-row" role="group" aria-label={tr('Что сравнить', 'Compare')}>
        {(Object.keys(modes) as Scenario['mode'][]).map((option) =>
          option === 'group' && choices.length <= minContacts
            ? null
            : (
              <button
                key={option}
                className="hz-chip"
                type="button"
                aria-pressed={mode === option}
                onClick={() => {
                  select(undefined)
                  showBefore(false)
                  change({ ...scenario, mode: option })
                }}
              >
                {modes[option]}
              </button>
            )
        )}
      </div>
      {isGroup ? <GroupPicker {...props} /> : <PairPicker {...props} />}
      {waiting && <p role="status">{tr('Сверяем доступ к профилям…', 'Checking profile access…')}</p>}
      {ready && (isGroup
        ? (current
          ? (
            <GroupResult
              original={original}
              next={next}
              indices={indices}
              rows={rows}
              current={current}
              select={select}
            />
          )
          : rows.length
          ? (
            <button className="hz-link" type="button" onClick={() => select(undefined)}>
              {tr(
                'Нет данных по этой шкале. К сравнению других шкал',
                'No scores for this scale. Compare the other scales',
              )}
            </button>
          )
          : <p role="status">{tr('Нет измерений для сравнения составов.', 'There are no scores to compare.')}</p>)
        : <PairResult people={next} mode={mode} select={select} />)}
      {hasChart && (
        <section id="team-charts" className="team-section" tabIndex={-1}>
          <h2 className="hz-chapter">{graphs}</h2>
          {isGroup && (ready
            ? (
              <div className="hz-row">
                <button type="button" className="hz-chip" aria-pressed={before} onClick={() => showBefore(true)}>
                  {tr('Исходный состав', 'Original team')}
                </button>
                <button type="button" className="hz-chip" aria-pressed={!before} onClick={() => showBefore(false)}>
                  {tr('Вариант', 'Proposed team')}
                </button>
              </div>
            )
            : <p className="hz-note">{tr('Исходный состав', 'Original team')}</p>)}
          <TeamCharts
            members={chart}
            indices={chart === next ? indices : undefined}
            selected={current?.code ?? axis ?? chart.find((m) => m.scores.length)?.scores[0].code ?? 'HUM'}
            onSelect={select}
          />
          <button
            className="hz-link"
            type="button"
            onClick={() => {
              const title = document.getElementById('scenario-title')
              title?.focus({ preventScroll: true })
              title?.scrollIntoView({ block: 'start' })
            }}
          >
            {tr('Вернуться к сравнению', 'Back to comparison')}
          </button>
        </section>
      )}
    </section>
  )
}
