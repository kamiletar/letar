import { useState } from 'react'
import type { analyseTeam, TeamMember } from './team-analysis'
import { TeamMarker } from './team-charts'
import { useCopy } from './ui'
import './team-matrix.css'

export type TeamPair = ReturnType<typeof analyseTeam>['pairs'][number]

const themes = {
  contact: ['Связь', 'Contact'],
  feedback: ['Отклик', 'Feedback'],
  space: ['Границы', 'Space'],
  decision: ['Решения', 'Decisions'],
  trust: ['Доверие', 'Trust'],
  pace: ['Темп', 'Pace'],
}

interface Props {
  members: TeamMember[]
  pairs: TeamPair[]
  selected?: TeamPair
  onSelect: (pair?: TeamPair) => void
}

export function TeamMatrix({ members, pairs, selected, onSelect }: Props) {
  const { tr, lang } = useCopy()
  const [participant, setParticipant] = useState<string>()
  const current = members.find((member) => member.id === participant) ?? selected?.left ?? pairs[0].left
  const missing = tr('Мало данных', 'Not enough data')
  const label = tr('Участник', 'Team member')
  const marker = (member: TeamMember) => (
    <>
      <TeamMarker index={members.indexOf(member)} />
      <bdi>{member.name}</bdi>
    </>
  )
  return (
    <div className="team-matrix">
      <label className="team-participant hz-note">
        {label}
        <select
          className="hz-field"
          value={current.id}
          aria-label={label}
          onChange={(event) => {
            setParticipant(event.target.value)
            onSelect()
          }}
        >
          {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
        </select>
      </label>
      <div
        className="team-grid"
        role="group"
        aria-label={tr('Пары команды', 'Team pairs')}
        style={{ gridTemplateColumns: `repeat(${members.length}, minmax(0, 1fr))` }}
      >
        {members.slice(0, -1).map((member, i) => (
          <span key={member.id} className="team-col" style={{ gridColumn: i + 2, gridRow: 1 }}>
            {marker(member)}
          </span>
        ))}
        {members.slice(1).map((member, i) => (
          <span key={member.id} className="team-row" style={{ gridColumn: 1, gridRow: i + 2 }}>
            {marker(member)}
          </span>
        ))}
        {members.flatMap((right, row) =>
          members.slice(0, row).map((left, col) => {
            const pair = pairs.find((item) => item.left === left && item.right === right)
            const peer = current === left ? right : current === right ? left : undefined
            const style = { gridRow: row + 1, gridColumn: col + 2 }
            const key = JSON.stringify([left.id, right.id])
            const names = left.name + ' · ' + right.name
            const mobileName = peer && <span className="team-peer">{marker(peer)}</span>
            if (!pair) {
              return (
                <span key={key} className="team-cell hz-note" style={style} data-visible={!!peer}>
                  {mobileName}
                  <span aria-label={names + ' · ' + missing}>{missing}</span>
                </span>
              )
            }
            const topic = themes[pair.insight.theme][lang === 'ru' ? 0 : 1]
            return (
              <button
                type="button"
                key={key}
                className="team-cell team-match hz-chip"
                style={style}
                data-visible={!!peer}
                aria-label={names + ' · ' + topic + ' · ' + pair.insight.title}
                aria-pressed={selected === pair}
                onClick={() => {
                  // После сужения окна выбранная ячейка должна остаться видимой в списке.
                  if (!peer) { setParticipant(left.id) }
                  onSelect(pair)
                }}
              >
                {mobileName}
                <span>{topic}</span>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
