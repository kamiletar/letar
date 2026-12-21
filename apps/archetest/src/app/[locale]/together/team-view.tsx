'use client'

import { useEffect, useRef, useState } from 'react'
import type { List } from './contacts'
import { readTeam } from './room.action'
import { sameTeam, savedTeams, saveTeams, useTeamChoices } from './team-picker'
import { TeamReport } from './team-report'
import { type Scenario, TeamScenario } from './team-scenario'
import { minContacts, validTeam } from './team-size'
import { Choice, useCopy } from './ui'
import './team.css'

type Result = Extract<Awaited<ReturnType<typeof readTeam>>, { status: 'team' }>

// Список контактов перепроверяет права каждые 10 секунд. Баллы обновляем раз в минуту.
// Из скрытой вкладки нельзя вернуться к ранее загруженному отчёту без проверки прав.
function useCurrentTeam(viewer: string, ids: string[], allowed: boolean, alternative?: string[]) {
  const [data, setData] = useState<(Result & { alternative?: string[] }) | 'offline' | 'closed'>()
  const [attempt, setAttempt] = useState(0)
  // Пока грузится новый вариант, срок действия уже видимой исходной команды не продлевается.
  useEffect(() => {
    if (typeof data !== 'object') { return }
    const left = data.expires - Date.now()
    if (left >= 2147483647) { return }
    const timer = window.setTimeout(
      () => setData((current) => current === data ? 'closed' : current),
      Math.max(0, left),
    )
    return () => window.clearTimeout(timer)
  }, [data])
  useEffect(() => {
    if (!allowed) { return }
    let version = 0
    function hide() {
      version++
      setData(undefined)
    }
    async function refresh() {
      if (document.hidden) {
        hide()
        return
      }
      const order = ++version
      try {
        const result = await readTeam({ viewer, ids, alternative })
        if (order !== version) { return }
        if (result.status !== 'team' || result.expires <= Date.now()) {
          setData('closed')
          return
        }
        setData({ ...result, alternative })
      } catch {
        if (order === version) { setData('offline') }
      }
    }
    const resume = () => {
      hide()
      void refresh()
    }
    const offline = () => {
      hide()
      setData('offline')
    }
    void refresh()
    const poll = window.setInterval(() => void refresh(), 60000)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', resume)
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('offline', offline)
    window.addEventListener('online', resume)
    return () => {
      version++
      window.clearInterval(poll)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', resume)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', resume)
    }
  }, [viewer, ids, allowed, attempt, alternative])
  return { data: allowed ? data : 'closed' as const, retry: () => setAttempt((prev) => prev + 1) }
}

export function TeamView({ list, ids, close }: { list: List; ids: string[]; close: () => void }) {
  const { tr } = useCopy()
  const choices = useTeamChoices(list)
  const [scenario, change] = useState<Scenario>()
  const switcher = useRef<HTMLButtonElement>(null)
  const draft = scenario?.mode === 'group' ? scenario.group : scenario?.pair
  const available = (id: string) => choices.some((choice) => choice.id === id)
  const allowed = validTeam(ids) && ids.every(available) && (!draft || draft.every(available))
  const alternative = draft && validTeam(draft) && draft.some((id) => !ids.includes(id)) ? draft : undefined
  const { data, retry } = useCurrentTeam(list.viewerId, ids, allowed, alternative)
  const [saved, setSaved] = useState(() => savedTeams(list.viewerId, choices).some((group) => sameTeam(group, ids)))
  const [failed, setFailed] = useState(false)
  const back = <Choice variant="plain" onClick={close}>{tr('Контакты', 'Contacts')}</Choice>
  if (!data || typeof data === 'string') {
    return (
      <div className="pair-stack pair-hub">
        <div>{back}</div>
        <h1 className="hz-chapter">{tr('Команда', 'Team')}</h1>
        {!data
          ? <p role="status">{tr('Сверяем доступ к профилям…', 'Checking profile access…')}</p>
          : data === 'offline'
          ? (
            <>
              <p role="alert">{tr('Не удалось обновить профили.', 'Could not refresh the profiles.')}</p>
              <Choice onClick={retry}>{tr('Повторить', 'Retry')}</Choice>
            </>
          )
          : (
            <p role="alert">
              {tr(
                'Состав больше недоступен. Вернитесь в контакты и выберите другой.',
                'This team is no longer available. Go back to contacts to choose another.',
              )}
            </p>
          )}
      </div>
    )
  }
  const profiles = [
    { id: 'self', name: tr('Вы', 'You'), scores: data.self },
    ...data.contacts.flatMap(({ id, scores }) => {
      const choice = choices.find((item) => item.id === id)
      return choice && (ids.includes(id) || (alternative === data.alternative && alternative?.includes(id)))
        ? [{ ...choice, scores }]
        : []
    }),
  ]
  const members = profiles.slice(0, ids.length + 1)
  function toggle() {
    const others = savedTeams(list.viewerId, choices).filter((pair) => !sameTeam(pair, ids))
    const ok = saveTeams(list.viewerId, saved ? others : [...others, ids])
    setFailed(!ok)
    if (ok) { setSaved(!saved) }
  }
  return (
    <TeamReport
      members={members}
      back={back}
      scenario={scenario && (
        <TeamScenario
          choices={choices}
          original={members}
          profiles={profiles}
          scenario={scenario}
          change={change}
        />
      )}
      save={
        <>
          <button
            className="hz-chip"
            type="button"
            ref={switcher}
            aria-expanded={!!scenario}
            onClick={() => {
              change(
                scenario ? undefined : {
                  mode: choices.length > minContacts ? 'group' : 'partner',
                  group: ids,
                  pair: [ids[0], ids[1]],
                },
              )
              requestAnimationFrame(() => {
                switcher.current?.focus({ preventScroll: true })
                switcher.current?.scrollIntoView?.({ block: scenario ? 'center' : 'start' })
              })
            }}
          >
            {scenario ? tr('Закрыть сравнение', 'Close comparison') : choices.length === minContacts
              ? tr('Сравнить коллег', 'Compare colleagues')
              : tr('Сравнить составы', 'Compare teams')}
          </button>
          {!scenario && (
            <>
              <Choice variant="plain" onClick={toggle}>
                {saved ? tr('Забыть состав', 'Forget team') : tr('Сохранить состав', 'Save team')}
              </Choice>
              <span className="hz-note" role="status">
                {failed
                  ? tr('Браузер не разрешил сохранить изменения.', 'Your browser blocked the change.')
                  : saved
                  ? tr('Состав сохранён в этом браузере.', 'Team saved in this browser.')
                  : tr('Только в этом браузере, без баллов.', 'Only in this browser, without scores.')}
              </span>
            </>
          )}
        </>
      }
    />
  )
}
