'use client'

import { Link } from '@/i18n/navigation'
import { Box, Text, VStack, Wrap } from '@chakra-ui/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CopyChoice } from '../_components/copy-choice'
import { ContextPicker, useContexts } from './context'
import type { Kind, Move } from './model'
import { PreviousExchange } from './previous-exchange'
import { type Request, type Response, type Room, roomAction } from './room.action'
import { SharedReport } from './shared-report'
import { Choice, Hero, Title, useCopy } from './ui'
import { WorkProfiles } from './work-profiles'

const storage = 'archetest:together:invite'
type List = Extract<Response, { status: 'list' }>
export function Together() {
  const { tr, lang, date } = useCopy()
  const contexts = useContexts()
  const [list, setList] = useState<List>()
  const [room, setRoom] = useState<Room>()
  const [incoming, setIncoming] = useState('')
  const [link, setLink] = useState('')
  const [login, setLogin] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [kind, setKind] = useState<Kind>('friends')
  const serial = useRef(0)
  const offline = error === 'offline'

  const live = room?.report.friend === 'live'
  const invitations = list?.rooms.filter((item) => !item.paired) ?? []
  const notice = tr(
    'Друзья видят имена и текущие баллы доступных шкал, включая состояния и триады. Ответы теста остаются личными. Любой может удалить связь.',
    'Friends see names and current scores on available scales, including states and triads. Test answers stay private. Either of you can remove the connection.',
  )
  const workNotice = tr(
    'После принятия ссылки оба увидят имена и текущие баллы друг друга, включая состояния и триады. Обмен действует 30 дней с создания ссылки. Его можно закрыть раньше.',
    'Accepting shares both names and current scores, including states and triads, for 30 days from link creation. Either person can stop sharing earlier.',
  )
  const profiles = live && room?.report.mine?.scores && room.report.other?.scores
    ? { mine: room.report.mine.scores, other: room.report.other.scores }
    : room?.workScores && { mine: room.workScores.mine.scores, other: room.workScores.other.scores }
  function forget() {
    setIncoming('')
    try {
      sessionStorage.removeItem(storage)
    } catch { /* Хранилище может быть недоступно. */ }
  }

  const run = useCallback(async (req: Request, quiet = false, resume = false) => {
    const ticket = ++serial.current
    if (!quiet) {
      setBusy(true)
      setError((prev) => prev === 'offline' ? prev : '')
    }
    const current = () => ticket === serial.current
    try {
      let result = await roomAction(req)
      if (result.status === 'unchanged') { return false }
      const saved = result.status === 'saved'
      if (!current()) { return false }
      if ((saved || result.status === 'closed') && !quiet) {
        window.dispatchEvent(new Event('archetest-profile-requests'))
      }
      if (
        result.status === 'created' || result.status === 'joined' || result.status === 'saved'
        || result.status === 'changed'
      ) {
        if (result.status === 'created') { setLink(location.origin + location.pathname + '#join=' + result.token) }
        if (result.status === 'joined') { forget() }
        if (result.status === 'changed') {
          setError('changed')
          window.scrollTo(0, 0)
        }
        if (req.op === 'write' && req.action.type === 'share') { window.scrollTo(0, 0) }
        const id = result.status === 'created' || result.status === 'joined' ? result.id : ('id' in req ? req.id : '')
        result = await roomAction({ op: 'open', id })
      }
      if (!current()) { return false }
      if (result.status === 'closed' || result.status === 'refresh') {
        if (result.status === 'refresh') { setError('refresh') }
        result = await roomAction({ op: 'list' })
      }
      if (!current()) { return false }
      setError((prev) => prev === 'offline' ? '' : prev)
      if (result.status === 'login') {
        setLogin(true)
        setList(undefined)
        setRoom(undefined)
        setLink('')
      } else if (result.status === 'list') {
        setLogin(false)
        setList(result)
        setRoom(undefined)
        setLink('')
        const key = storage + ':room:' + result.viewerId
        try {
          const id = resume ? sessionStorage.getItem(key) : null
          if (id && result.rooms.some((r) => r.id === id && r.friend)) {
            result = await roomAction({ op: 'open', id })
            if (!current()) { return false }
            if (result.status === 'room') { setRoom(result) }
          } else { sessionStorage.removeItem(key) }
        } catch { /* Список доступен без восстановления. */ }
      } else if (result.status === 'room') {
        if (result.paired) { setLink('') }
        if (result.report.friend === 'live') {
          try {
            sessionStorage.setItem(storage + ':room:' + result.viewerId, result.id)
          } catch { /* Восстановление необязательно. */ }
        }
        if (
          (!quiet && req.op !== 'write'
            || result.report.friend === 'live' && req.op === 'write' && req.action.type === 'friend') && window.scrollY
        ) { window.scrollTo(0, 0) }
        setRoom(result)
        return saved
      } else {
        if (result.status === 'duplicate') { forget() }
        setError(result.status)
        if (result.status === 'unavailable') {
          setRoom(undefined)
          setList(undefined)
          setLink('')
          if (req.op === 'join') { forget() }
        }
      }
    } catch {
      if (current()) {
        // При потере ответа не повторяем запись. Сначала заново читаем состояние.
        setError('offline')
        setLink('')
      }
    } finally {
      if (current()) { setBusy(false) }
    }
    return false
  }, [])

  useEffect(() => {
    const invalidate = () => {
      serial.current++
    }
    const showContacts = () => {
      if (location.hash === '#contacts') { history.replaceState(null, '', location.pathname + location.search) }
      setIncoming('')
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
        setList(undefined)
        setRoom(undefined)
        setIncoming(pending)
      }
      void run({ op: 'list', token: pending }, false, !pending)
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
  }, [run])

  // Если вход изменился в соседней вкладке, нельзя подставлять прежние черты и ответы.
  const switched = room && room.viewerId !== list?.viewerId
  const id = switched ? undefined : room?.id
  const revision = room?.revision
  const viewer = room?.viewerId
  useEffect(() => {
    if (!id || busy) { return }
    const refresh = () => {
      if (document.visibilityState === 'visible') { void run({ op: 'open', id }, true) }
    }
    // Проверяем отзыв каждые 10 секунд, баллы — при возврате и раз в минуту.
    let ticks = 0
    const timer = setInterval(() => {
      if (!live || offline || ++ticks % 6 === 0) {
        refresh()
        return
      }
      if (document.visibilityState === 'visible') {
        void run({ op: 'open', id, knownRevision: revision, viewer }, true)
      }
    }, 10000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('online', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [id, busy, run, live, offline, revision, viewer])

  const back = () => run({ op: 'list', token: incoming || undefined })
  const move = async (action: Move) => {
    if (!room || offline || switched || busy) { return false }
    return (await run({ op: 'write', id: room.id, host: room.host, revision: room.revision, action })) === true
  }
  const errors: Record<string, string> = {
    duplicate: tr(
      'Вы уже друзья. Откройте сравнение в списке.',
      'You are already friends. Open the comparison in your list.',
    ),
    changed: tr(
      'Другой участник обновил сравнение. Проверьте изменения и подтвердите свой выбор ещё раз.',
      'The comparison changed. Review it and confirm your choice again.',
    ),
    unavailable: tr(
      'Доступ закрыт, срок истёк или ссылка уже использована. Попросите новое приглашение.',
      'Access ended or the link was already used. Ask for a new invitation.',
    ),
    switched: tr('Аккаунт изменился. Откройте свои сравнения.', 'Your account changed. Open your comparisons.'),
    offline: tr(
      'Нет связи с сервером. Когда связь восстановится, мы снова проверим доступ. Не закрывайте вкладку.',
      'We lost the connection. Keep this tab open while we check your access again.',
    ),
    refresh: tr(
      'Профиль изменился. Откройте сравнение заново и проверьте доступные черты.',
      'Your profile changed. Reopen the comparison to review your traits.',
    ),
    limit: tr(
      'Закройте одно из десяти активных сравнений, чтобы создать новое.',
      'Close one of your ten active comparisons to start another.',
    ),
  }
  return (
    <VStack align="stretch" gap="5" data-print-hide="">
      {!room && !incoming && (login || list && !list.rooms.length) && <Hero />}
      {(!room && (incoming || Boolean(list?.rooms.length)) || room && !profiles) && (
        <Text asChild fontSize="3xl" fontFamily="Georgia, serif">
          <h1>{tr('Как нам вместе', 'Better together')}</h1>
        </Text>
      )}
      {(error || switched) && (
        <Box role="alert">
          <Text mb="2">{errors[switched ? 'switched' : error]}</Text>
          {offline && id
            ? (
              <Choice disabled={busy} onClick={() => run({ op: 'open', id })}>
                {tr('Проверить доступ', 'Check access')}
              </Choice>
            )
            : <Choice disabled={busy} onClick={back}>{tr('Обновить список', 'Refresh list')}</Choice>}
        </Box>
      )}
      {login && (
        <Box>
          <Text mb="3">
            {incoming
              ? tr(
                'Вас пригласили сравнить профили. После входа вы сможете принять приглашение или отказаться.',
                'You’re invited to compare profiles. After signing in you can accept or decline.',
              )
              : tr(
                'Войдите, чтобы пригласить другого человека или вернуться к сравнению.',
                'Sign in to invite someone or return to a comparison.',
              )}
          </Text>
          <Choice asChild variant="solid">
            <a href={'/sign-in?callbackURL=' + encodeURIComponent(lang === 'ru' ? '/together' : '/en/together')}>
              {tr('Войти', 'Sign in')}
            </a>
          </Choice>
        </Box>
      )}
      {busy && !list && <Text role="status">{tr('Проверяем доступ…', 'Checking access…')}</Text>}
      {list && !room && !offline && (
        <VStack align="stretch" gap="4">
          {incoming
            ? (
              <>
                {list.invitation
                  ? (
                    <>
                      <Title>{tr('Вас пригласили', 'Invitation')} · {contexts[list.invitation.kind].label}</Title>
                      {list.invitation.friend
                        ? (
                          <>
                            <Text fontWeight="bold">
                              {list.invitation.name || tr('Приглашение в друзья', 'Friend invitation')}
                            </Text>
                            <Text>{notice}</Text>
                          </>
                        )
                        : (
                          <>
                            <Text>
                              {tr('Сравнение доступно до', 'Available until')} {date(list.invitation.expires)}
                            </Text>
                            {list.invitation.workProfiles
                              ? (
                                <>
                                  <Text fontWeight="bold">{list.invitation.name}</Text>
                                  <Text>{workNotice}</Text>
                                </>
                              )
                              : (
                                <Text>
                                  {tr(
                                    'Прежнее приглашение. Доступ к профилям можно открыть после присоединения.',
                                    'Earlier invitation. You can enable profile sharing after joining.',
                                  )}
                                </Text>
                              )}
                          </>
                        )}
                      <Wrap>
                        <Choice
                          variant="solid"
                          disabled={busy}
                          onClick={() =>
                            run({
                              op: 'join',
                              token: incoming,
                              friend: list.invitation?.friend,
                              workProfiles: list.invitation?.workProfiles,
                            })}
                        >
                          {list.invitation.friend
                            ? tr('Добавить в друзья', 'Add friend')
                            : list.invitation.workProfiles
                            ? tr('Принять и сравнить профили', 'Accept and compare profiles')
                            : tr('Принять приглашение', 'Accept invitation')}
                        </Choice>
                        <Choice disabled={busy} onClick={forget}>{tr('Отказаться', 'Decline')}</Choice>
                      </Wrap>
                    </>
                  )
                  : (
                    <>
                      <Text role="alert">{errors.unavailable}</Text>
                      <Choice onClick={forget}>{tr('Вернуться к сравнениям', 'Back to comparisons')}</Choice>
                    </>
                  )}
              </>
            )
            : (
              <>
                {list.requests.length > 0 && (
                  <VStack align="stretch" bg="orange.subtle" borderRadius="xl" p="4" gap="2">
                    <Title>{tr('Уведомления', 'Notifications')}</Title>
                    {list.requests.map((request) => (
                      <Choice
                        key={request.id}
                        disabled={busy}
                        onClick={() => run({ op: 'open', id: request.id })}
                      >
                        {tr('Коллега предложил сравнить профили', 'A colleague requested profile sharing')} ·{' '}
                        {request.code}
                      </Choice>
                    ))}
                  </VStack>
                )}
                <Title>{tr('Контакты', 'Contacts')}</Title>
                {list.contacts.length > 0
                  ? list.contacts.map(({ name, roles }) => (
                    <Box key={roles[0].id} bg="bg.subtle" borderRadius="xl" p="4">
                      <Text asChild fontWeight="semibold" mb="2">
                        <h3>
                          <button
                            type="button"
                            disabled={busy}
                            style={{ minHeight: 44, textAlign: 'left' }}
                            onClick={() =>
                              run({ op: 'open', id: roles[0].id })}
                          >
                            {name || tr('Контакт', 'Contact') + ' · ' + roles[0].code} →
                          </button>
                        </h3>
                      </Text>
                      <Wrap>
                        {roles.map((role) => (
                          <Choice
                            key={role.id}
                            disabled={busy}
                            onClick={() => run({ op: 'open', id: role.id })}
                          >
                            {role.kind === 'friends'
                              ? tr('Друг', 'Friend')
                              : role.kind === 'work'
                              ? tr('Коллега', 'Colleague')
                              : contexts[role.kind].label}
                            {roles.filter((item) =>
                                item.kind === role.kind
                              ).length > 1
                              ? ' · ' + role.code
                              : ''}
                          </Choice>
                        ))}
                      </Wrap>
                    </Box>
                  ))
                  : (
                    <Text color="fg.muted">
                      {tr(
                        'Здесь появятся люди, с которыми у вас есть принятое сравнение.',
                        'People appear here once a comparison invitation has been accepted.',
                      )}
                    </Text>
                  )}
                {invitations.length > 0 && (
                  <>
                    <Title>{tr('Ожидают ответа', 'Awaiting a response')}</Title>
                    {invitations.map((item) => (
                      <Choice
                        key={item.id}
                        disabled={busy}
                        onClick={() => run({ op: 'open', id: item.id })}
                      >
                        {contexts[item.kind].label} · {item.code} · {tr('до', 'until')} {date(item.expires)}
                      </Choice>
                    ))}
                  </>
                )}
                <Title>{tr('Ваши отношения', 'Your relationship')}</Title>
                <ContextPicker kind={kind} choose={setKind} />
                <Text color="fg.muted" fontSize="sm">{kind === 'work' ? workNotice : notice}</Text>
                <Box>
                  <Choice
                    variant="solid"
                    disabled={busy}
                    onClick={() =>
                      run({
                        op: 'create',
                        kind,
                        friend: kind === 'work' ? undefined : true,
                        workProfiles: kind === 'work' ? true : undefined,
                      })}
                  >
                    {kind === 'work'
                      ? tr('Создать приглашение', 'Create invitation')
                      : tr('Пригласить в друзья', 'Invite a friend')}
                  </Choice>
                </Box>
              </>
            )}
        </VStack>
      )}
      {room && list && !switched && (
        <VStack
          display={offline ? 'none' : undefined}
          key={[room.id, room.host, room.report.generation, live].join(':')}
          align="stretch"
          gap="5"
        >
          <Wrap align="center" justify="space-between" mb="4">
            <Choice disabled={busy} onClick={back}>{tr('Все контакты', 'All contacts')}</Choice>
            <Text fontSize="sm">
              {profiles
                ? <>{room.name || room.report.code}{!live && <>· {tr('до', 'until')} {date(room.expires)}</>}</>
                : <>{contexts[room.report.kind].label} · {tr('до', 'until')} {date(room.expires)}</>}
            </Text>
          </Wrap>
          {room.paired && !live && room.report.kind !== 'work' && (
            <Box bg="bg.subtle" p="4" borderRadius="xl">
              <Title>{tr('Сравнить текущие профили', 'Compare current profiles')}</Title>
              <Text my="2">{notice}</Text>
              {room.report.friend === (room.host ? 'a' : 'b')
                ? <Text>{tr('Запрос отправлен', 'Request sent')}</Text>
                : (
                  <Choice
                    disabled={busy}
                    variant="solid"
                    onClick={() => move({ type: 'friend' })}
                  >
                    {tr('Добавить в друзья', 'Add friend')}
                  </Choice>
                )}
            </Box>
          )}
          {!room.paired
            ? (
              <>
                <Title>{tr('Отправьте ссылку лично', 'Send the link privately')}</Title>
                <Text>
                  {room.report.friend || room.report.workProfiles
                    ? tr(
                      'Первый, кто примет приглашение, получит доступ к вашим результатам. Отправьте ссылку только этому человеку.',
                      'The first person to accept will see your results. Send the link only to the intended friend.',
                    )
                    : tr('Ссылка действует для одного человека.', 'This link is for one person.')}
                </Text>
                {link
                  ? (
                    <Box>
                      <Text userSelect="all" mb="3">{link}</Text>
                      <CopyChoice value={link} />
                    </Box>
                  )
                  : (
                    <Choice
                      disabled={busy}
                      onClick={() => run({ op: 'replace', id: room.id })}
                    >
                      {tr('Заменить прежнюю ссылку новой', 'Replace the previous link')}
                    </Choice>
                  )}
              </>
            )
            : !offline && (
              <>
                {profiles && (
                  <SharedReport
                    {...profiles}
                    name={room.name || tr('Собеседник', 'Other person')}
                    host={room.host}
                    kind={room.report.kind}
                  />
                )}
                {room.paired && room.report.kind === 'work' && !offline && (
                  <WorkProfiles
                    room={room}
                    busy={busy}
                    move={move}
                    openFriend={() => {
                      if (room.friendshipId) { void run({ op: 'open', id: room.friendshipId }) }
                    }}
                  />
                )}

                <PreviousExchange room={room} move={move} busy={busy} />
              </>
            )}
          <details style={{ marginTop: 24 }}>
            <summary>
              {live
                ? tr('Удалить из друзей', 'Remove friend')
                : tr('Завершить обмен и удалить данные', 'End sharing and delete data')}
            </summary>
            <Text my="3">
              {tr(
                'Оба потеряют доступ к этому сравнению и его истории. Исходные профили сохранятся. Снимки экрана отозвать нельзя.',
                'Both of you will lose this comparison and its history. Original profiles stay intact. Screenshots cannot be recalled.',
              )}
            </Text>
            <Choice colorPalette="red" disabled={busy} onClick={() => run({ op: 'close', id: room.id })}>
              {tr('Удалить для обоих', 'Delete for both')}
            </Choice>
          </details>
        </VStack>
      )}
      <Box color="brand.fg" textDecoration="underline">
        <Link href="/profile">{tr('Мой профиль', 'My profile')}</Link>
      </Box>
    </VStack>
  )
}
