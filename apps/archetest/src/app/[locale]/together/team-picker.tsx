'use client'

import { useState } from 'react'
import { LuArrowRight, LuCheck, LuUsersRound } from 'react-icons/lu'
import { ContactDialog } from './contact-dialog'
import type { List } from './contacts'
import { maxContacts, minContacts, validTeam } from './team-size'
import { Choice, useCopy } from './ui'

type TeamChoice = { id: string; name: string }
export function useTeamChoices(list: List): TeamChoice[] {
  const { tr } = useCopy()
  const available = list.contacts.flatMap((contact) => {
    const room = contact.roles.find((r) => r.id === contact.primaryId && r.paired && r.profiles)
    return room
      ? [{ id: room.id, name: contact.name || tr('Контакт · ', 'Contact · ') + room.code, code: room.code }]
      : []
  })
  // Тёзки должны отличаться и в списке выбора, и на графиках.
  return available.map(({ id, name, code }) => ({
    id,
    name: available.some((other) => other.id !== id && other.name === name) || name === tr('Вы', 'You')
      ? name + ' · ' + code
      : name,
  }))
}

const key = (viewer: string) => 'archetest:teams:' + viewer
export function sameTeam(group: string[], ids: string[]) {
  return group.length === ids.length && validTeam(group) && group.every((id) => ids.includes(id))
}

// Имена и баллы никогда не попадают в хранилище. Новая связь получает другой ID.
export function savedTeams(viewer: string, choices: TeamChoice[]): string[][] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key(viewer)) ?? '[]')
    if (!Array.isArray(data)) { return [] }
    const groups: string[][] = []
    for (const group of data) {
      if (
        Array.isArray(group) && validTeam(group)
        && group.every((id) => choices.some((person) => person.id === id))
        && !groups.some((saved) => sameTeam(saved, group))
      ) {
        groups.push(group)
      }
    }
    return groups
  } catch {
    return []
  }
}

export function saveTeams(viewer: string, teams: string[][]) {
  try {
    if (teams.length) { localStorage.setItem(key(viewer), JSON.stringify(teams)) }
    else { localStorage.removeItem(key(viewer)) }
    return true
  } catch {
    return false
  }
}

export function TeamEntry({ list, busy, open }: { list: List; busy: boolean; open: (ids: string[]) => void }) {
  const { tr } = useCopy()
  const choices = useTeamChoices(list)
  const [picked, pick] = useState<string[]>()
  const selected = picked?.filter((id) => choices.some((item) => item.id === id)) ?? []
  if (choices.length < minContacts) {
    return list.contacts.length > 0
      ? (
        <p className="hz-note team-hint">
          {tr(
            'Чтобы собрать команду, нужен обмен профилями хотя бы с двумя контактами.',
            'Share profiles with at least two contacts to build a team.',
          )}
        </p>
      )
      : null
  }
  const saved = savedTeams(list.viewerId, choices)
  const title = tr('Собрать команду', 'Build a team')
  const canChoose = choices.length > minContacts
  return (
    <section className="team-entry" aria-label={tr('Команды', 'Teams')}>
      <div className="contact-between">
        <div>
          <h2 className="hz-title">{tr('Как работать вместе', 'Working as a team')}</h2>
          <p className="hz-note">
            {tr(
              'От 3 до 8 человек, включая вас. Разбор виден только вам.',
              '3 to 8 people, including you. Only you see the report.',
            )}
          </p>
        </div>
        {(canChoose || !saved.length) && (
          <Choice
            disabled={busy}
            aria-haspopup={canChoose ? 'dialog' : undefined}
            onClick={(event) => {
              event.currentTarget.focus()
              if (!canChoose) { open(choices.map(({ id }) => id)) }
              else { pick([]) }
            }}
          >
            <LuUsersRound aria-hidden />
            {title}
          </Choice>
        )}
      </div>
      {saved.length > 0 && (
        <div className="team-saved">
          {saved.map((group) => (
            <button
              type="button"
              key={JSON.stringify(group)}
              className="hz-link"
              disabled={busy}
              onClick={() => open(group)}
            >
              <bdi>{[tr('Вы', 'You'), ...group.map((id) => choices.find((x) => x.id === id)?.name)].join(' · ')}</bdi>
              <LuArrowRight aria-hidden />
            </button>
          ))}
        </div>
      )}
      {picked && (
        <ContactDialog title={title} close={() => pick(undefined)} busy={busy}>
          <p>{tr('Вы уже в команде. Выберите от 2 до 7 контактов.', 'You’re on the team. Choose 2 to 7 contacts.')}</p>
          <div className="team-options">
            {choices.map(({ id, name }) => {
              const active = selected.includes(id)
              return (
                <Choice
                  key={id}
                  aria-pressed={active}
                  disabled={!active && selected.length >= maxContacts}
                  onClick={() =>
                    pick(
                      active
                        ? selected.filter((x) => x !== id)
                        : [...selected, id],
                    )}
                >
                  {active && <LuCheck aria-hidden />}
                  <bdi>{name}</bdi>
                </Choice>
              )
            })}
          </div>
          <p className="hz-note">
            {tr(
              'Контакты не увидят друг друга и не получат уведомлений.',
              'Contacts won’t see each other or get notified.',
            )}
          </p>
          <div className="contact-between">
            <span className="hz-note" role="status">
              {tr('В команде', 'Team size')} · {selected.length + 1} / {maxContacts + 1}
            </span>
            <Choice variant="solid" disabled={!validTeam(selected) || busy} onClick={() => open(selected)}>
              {tr('Показать разбор', 'View report')}
            </Choice>
          </div>
        </ContactDialog>
      )}
    </section>
  )
}
