'use client'

import { Link } from '@/i18n/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ContactRoom } from './contact-room'
import { Contacts, type List, ManageContact } from './contacts'
import { Invitation, type SentLink, shareInvitation } from './invitation'
import { type Request, type Room, roomAction } from './room.action'
import { TeamView } from './team-view'
import { Choice, useCopy } from './ui'

const storage = 'archetest:together:invite'
const roomKey = (viewer: string) => storage + ':room:' + viewer
type Mode = 'user' | 'poll' | 'resume' | 'manage'
export function Together() {
  const { tr, lang } = useCopy()
  const [list, setList] = useState<List>()
  const [room, setRoom] = useState<Room>()
  const [team, setTeam] = useState<string[]>()
  const [incoming, setIncoming] = useState('')
  const [link, setLink] = useState<SentLink>()
  const [login, setLogin] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [manage, setManage] = useState<string>()
  const [opening, setOpening] = useState<string>()
  const serial = useRef(0)
  const inFlight = useRef(false)
  const offline = error === 'offline'
  const viewer = list?.viewerId
  const id = room?.id ?? opening
  const revision = room?.revision
  const live = room?.report.friend === 'live'

  const forget = useCallback(() => {
    setIncoming('')
    try {
      sessionStorage.removeItem(storage)
    } catch { /* Хранилище может быть недоступно. */ }
  }, [])

  const run = useCallback(async (req: Request, mode: Mode = 'user', target?: string) => {
    // Медленный ответ об отзыве должен дойти до экрана даже при частых сигналах обновления.
    // Явный переход пользователя по-прежнему может вытеснить фоновое чтение.
    const quiet = mode === 'poll'
    if (quiet && inFlight.current) { return false }
    inFlight.current = true
    const ticket = ++serial.current
    const current = () => ticket === serial.current
    if (!quiet) {
      setBusy(true)
      setError((prev) => prev === 'offline' ? prev : '')
    }
    function clear() {
      setTeam(undefined)
      setOpening(undefined)
      setList(undefined)
      setRoom(undefined)
      setLink(undefined)
      setManage(undefined)
      if (req.viewer) {
        try {
          sessionStorage.removeItem(roomKey(req.viewer))
        } catch { /* Без восстановления. */ }
      }
    }
    try {
      let result = await roomAction(req)
      if (!current() || result.status === 'unchanged') { return false }
      if (result.status === 'labelsSaved' && req.op === 'labels') {
        setList((list) =>
          list && list.viewerId === req.viewer
            ? {
              ...list,
              contacts: list.contacts.map((item) => item.primaryId === req.id ? { ...item, labels: req.labels } : item),
            }
            : list
        )
        setManage(undefined)
        return true
      }
      const saved = result.status === 'saved'
      if (saved || result.status === 'closed' || result.status === 'joined') {
        window.dispatchEvent(new Event('archetest-profile-requests'))
      }
      if (result.status === 'created') {
        const url = location.origin + location.pathname + '#join=' + result.token
        const outcome = await shareInvitation(url)
        if (!current()) { return false }
        setLink({ id: result.id, url, result: outcome })
        result = await roomAction({ op: 'list', viewer: req.viewer })
      } else if (result.status === 'joined' || result.status === 'saved' || result.status === 'changed') {
        if (result.status === 'changed') { setError('changed') }
        const id = result.status === 'joined' ? result.id : ('id' in req ? req.id : '')
        if (result.status === 'joined') {
          // Ссылка уже погашена. При обрыве восстанавливаем только чтение с проверкой прав.
          forget()
          setOpening(id)
          if (req.viewer) {
            try {
              sessionStorage.setItem(roomKey(req.viewer), id)
            } catch { /* Доступно в этой вкладке. */ }
          }
        }
        result = await roomAction({ op: 'open', id, viewer: req.viewer })
      } else if (result.status === 'closed' || result.status === 'refresh') {
        if (result.status === 'refresh') { setError('refresh') }
        setRoom(undefined)
        setManage(undefined)
        setLink(undefined)
        result = await roomAction({ op: 'list', viewer: req.viewer })
      }
      if (!current()) { return false }
      if (result.status === 'list' && mode === 'resume') {
        let prior: string | null = null
        try {
          prior = sessionStorage.getItem(roomKey(result.viewerId))
        } catch { /* Восстановление необязательно. */ }
        if (prior && result.rooms.some((item) => item.id === prior && item.paired)) {
          setList(result)
          result = await roomAction({ op: 'open', id: prior, viewer: result.viewerId })
          if (!current()) { return false }
        }
      }
      setError((prev) => prev === 'offline' ? '' : prev)
      if (
        result.status === 'changedAccount' || ('viewerId' in result && req.viewer && req.viewer !== result.viewerId)
      ) {
        clear()
        forget()
        setError('changedAccount')
      } else if (result.status === 'login') {
        clear()
        if (req.viewer) { forget() }
        setLogin(true)
      } else if (result.status === 'list') {
        setOpening(undefined)
        setLogin(false)
        setList(result)
        const { rooms } = result
        setLink((prev) => rooms.some((item) => item.id === prev?.id && !item.paired) ? prev : undefined)
        if (mode === 'manage' && target && rooms.some((item) => item.id === target && item.paired)) {
          setManage(target)
        } else {
          if (mode === 'manage') { setError('unavailable') }
          if (!quiet) { setManage(undefined) }
          setRoom(undefined)
          try {
            sessionStorage.removeItem(roomKey(result.viewerId))
          } catch { /* Список доступен без восстановления. */ }
        }
      } else if (result.status === 'room' && result.paired) {
        setOpening(undefined)
        setRoom(result)
        setLink(undefined)
        if (!quiet) { setManage(undefined) }
        try {
          sessionStorage.setItem(roomKey(result.viewerId), result.id)
        } catch { /* Восстановление необязательно. */ }
        return saved
      } else {
        setManage(undefined)
        if (result.status === 'unavailable' || result.status === 'room') {
          clear()
          forget()
          setError('unavailable')
        } else { setError(result.status) }
      }
    } catch {
      if (current()) {
        // Оставляем выбор в открытом диалоге для повторного сохранения.
        if (req.op === 'labels') { return false }
        // После потери ответа проверяем права повторным чтением, не повторяя запись.
        setError('offline')
        setManage(undefined)
        setLink(undefined)
      }
    } finally {
      if (current()) {
        inFlight.current = false
        setBusy(false)
      }
    }
    return false
  }, [forget])

  const act = (req: Request) => run(req.op === 'labels' ? req : { ...req, viewer })
  useEffect(() => {
    const invalidate = () => {
      serial.current++
    }
    const showContacts = () => {
      setTeam(undefined)
      if (location.hash === '#contacts') { history.replaceState(null, '', location.pathname + location.search) }
      forget()
      setOpening(undefined)
      setManage(undefined)
      setRoom(undefined)
      setList(undefined)
      setLink(undefined)
      void run({ op: 'list' })
    }
    // Ссылку могут открыть повторно в той же вкладке после отказа.
    function loadInvitation() {
      if (location.hash === '#contacts') {
        showContacts()
        return
      }
      const token = /^#join=([\w-]{43})$/.exec(location.hash)?.[1]
      let pending = token
      if (token) {
        try {
          sessionStorage.setItem(storage, token)
        } catch { /* Повторный вход потребует вновь открыть ссылку. */ }
        // Передача внутреннего state Next оставляет прежний адрес в роутере.
        // Публичный вызов обновляет и адресную строку, и канонический URL вкладки.
        history.replaceState(null, '', location.pathname + location.search)
      } else {
        try {
          pending = sessionStorage.getItem(storage) ?? undefined
        } catch { /* Нужна исходная ссылка. */ }
      }
      if (pending) {
        setTeam(undefined)
        setOpening(undefined)
        setManage(undefined)
        setLink(undefined)
        setList(undefined)
        setRoom(undefined)
        setIncoming(pending)
      }
      void run({ op: 'list', token: pending }, pending ? 'user' : 'resume')
    }
    const start = window.setTimeout(loadInvitation, 0)
    function onHashChange() {
      if (location.hash.startsWith('#join=') || location.hash === '#contacts') {
        window.clearTimeout(start)
        loadInvitation()
        window.scrollTo(0, 0)
      }
    }
    // Повторный переход в Chromium может вызвать только popstate.
    // Читаем фрагмент до восстановления маршрута и убираем его до второго события.
    window.addEventListener('popstate', onHashChange, true)
    window.addEventListener('hashchange', onHashChange)
    window.addEventListener('archetest-open-contacts', showContacts)
    return () => {
      window.removeEventListener('popstate', onHashChange, true)
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('archetest-open-contacts', showContacts)
      window.clearTimeout(start)
      invalidate()
    }
  }, [run, forget])

  // Проверяем принятие и отзыв в активной вкладке. Полный профиль перечитываем при возврате и раз в минуту.
  useEffect(() => {
    if (busy || (!viewer && !offline)) { return }
    let ticks = 0
    const refresh = (light = false) => {
      if (document.visibilityState === 'visible') {
        void run(
          id
            ? { op: 'open', id, viewer, knownRevision: light ? revision : undefined }
            : { op: 'list', viewer, token: incoming || undefined, poll: true },
          'poll',
        )
      }
    }
    const full = () => refresh()
    const timer = setInterval(() => refresh(live && !offline && ++ticks % 6 !== 0), 10000)
    document.addEventListener('visibilitychange', full)
    window.addEventListener('pageshow', full)
    window.addEventListener('online', full)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', full)
      window.removeEventListener('pageshow', full)
      window.removeEventListener('online', full)
    }
  }, [id, viewer, busy, run, live, offline, revision, incoming])

  const sent = link?.url
  useEffect(() => {
    if (sent && !busy) { document.querySelector<HTMLElement>('.contact-sent [role="status"]')?.focus() }
  }, [sent, busy])
  const ready = Boolean(list && !offline)
  useEffect(() => {
    if (!ready) { return }
    const heading = document.querySelector<HTMLElement>('.together h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
      if (window.scrollY) { window.scrollTo(0, 0) }
    }
  }, [id, ready, incoming, team])

  const errors: Record<string, string> = {
    duplicate: tr(
      'Вы уже обмениваетесь профилями. Откройте контакт в списке.',
      'You already share profiles. Open the contact in your list.',
    ),
    changed: tr(
      'Другой участник обновил сравнение. Проверьте изменения и подтвердите свой выбор ещё раз.',
      'The comparison changed. Review it and confirm your choice again.',
    ),
    unavailable: tr(
      'Доступ закрыт, срок истёк или ссылка уже использована. Попросите новое приглашение.',
      'Access ended or the link was already used. Ask for a new invitation.',
    ),
    changedAccount: tr('Аккаунт изменился. Откройте свои контакты.', 'Your account changed. Open your contacts.'),
    offline: tr(
      'Нет связи с сервером. Когда связь восстановится, мы снова проверим доступ. Не закрывайте вкладку.',
      'We lost the connection. Keep this tab open while we check your access again.',
    ),
    refresh: tr('Данные изменились. Проверьте обновлённый список.', 'Details changed. Check the updated list.'),
    limit: tr(
      'Закройте одно из десяти активных сравнений или отзовите ссылку, чтобы создать новое приглашение.',
      'Close a comparison or revoke a link to create another invitation. The limit is ten.',
    ),
  }
  const contact = manage && list?.contacts.find((item) => item.roles.some((role) => role.id === manage))
  const invitation = list?.invitation ?? null
  return (
    <div data-print-hide="" className={room || team ? 'pair-stack' : 'pair-stack pair-hub'}>
      {error && (
        <div className="hz-panel pair-stack" role="alert">
          <p className="hz-error">{errors[error]}</p>
          {offline && id
            ? (
              <Choice disabled={busy} onClick={() => act({ op: 'open', id })}>
                {tr('Проверить доступ', 'Check access')}
              </Choice>
            )
            : (
              <Choice disabled={busy} onClick={() => act({ op: 'list', token: incoming || undefined })}>
                {tr('Обновить список', 'Refresh list')}
              </Choice>
            )}
        </div>
      )}
      {login && (
        <div className="pair-stack contact-card">
          <h1 className="hz-chapter">{incoming ? tr('Приглашение', 'Invitation') : tr('Контакты', 'Contacts')}</h1>
          <p>
            {incoming
              ? tr(
                'Вас пригласили сравнить профили. После входа вы сможете принять приглашение или отказаться.',
                'You’re invited to compare profiles. After signing in you can accept or decline.',
              )
              : tr(
                'Войдите, чтобы пригласить другого человека или вернуться к сравнению.',
                'Sign in to invite someone or return to a comparison.',
              )}
          </p>
          <a
            className="hz-button"
            href={'/sign-in?callbackURL=' + encodeURIComponent(lang === 'ru' ? '/together' : '/en/together')}
          >
            {tr('Войти', 'Sign in')}
          </a>
        </div>
      )}
      {busy && !manage && (
        <p className={list ? 'contact-progress' : undefined} role="status" aria-busy="true">
          {tr('Проверяем доступ…', 'Checking access…')}
        </p>
      )}
      {list && !room && !opening && !offline && (incoming
        ? (
          <Invitation
            invitation={invitation}
            busy={busy}
            decline={forget}
            accept={() =>
              act({
                op: 'join',
                token: incoming,
                friend: invitation?.friend,
                workProfiles: invitation?.workProfiles,
                temporary: invitation?.temporary,
              })}
          />
        )
        : team
        ? (
          <TeamView
            key={JSON.stringify([list.viewerId, ...team])}
            ids={team}
            list={list}
            close={() => setTeam(undefined)}
          />
        )
        : (
          <Contacts
            key={list.viewerId}
            list={list}
            busy={busy}
            run={act}
            manage={setManage}
            link={link}
            openTeam={setTeam}
          />
        ))}
      {room && list && (
        <ContactRoom
          key={[room.viewerId, room.id, room.host, room.report.generation, live].join(':')}
          room={room}
          busy={busy}
          run={act}
          offline={offline}
          manage={() => run({ op: 'list', viewer }, 'manage', room.id)}
        />
      )}
      {contact && list && (
        <ManageContact
          key={contact.contactKey}
          viewer={list.viewerId}
          contact={contact}
          busy={busy}
          run={act}
          close={() => setManage(undefined)}
          current={id}
        />
      )}
      {room && !offline && (
        <div>
          <Link href="/profile" className="hz-link">{tr('Мой профиль', 'My profile')}</Link>
        </div>
      )}
    </div>
  )
}
