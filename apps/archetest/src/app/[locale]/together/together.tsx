'use client'

import { Link } from '@/i18n/navigation'
import { Box, Text, VStack, Wrap } from '@chakra-ui/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CopyChoice } from '../_components/copy-choice'
import { ContextPicker, ContextPreview, useContexts } from './context'
import { Interview } from './interview'
import type { Kind, Move } from './model'
import { type Request, type Response, type Room, roomAction } from './room.action'
import { SharedReport } from './shared-report'
import { Choice, Hero, Title, useCopy } from './ui'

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
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [kind, setKind] = useState<Kind>('couple')
  const serial = useRef(0)
  const offline = error === 'offline'

  function forget() {
    setIncoming('')
    try {
      sessionStorage.removeItem(storage)
    } catch { /* Хранилище может быть недоступно. */ }
  }

  const run = useCallback(async (req: Request, quiet = false) => {
    const ticket = ++serial.current
    if (!quiet) {
      setBusy(true)
      setError((prev) => prev === 'offline' ? prev : '')
    }
    const current = () => ticket === serial.current
    try {
      let result = await roomAction(req)
      const saved = result.status === 'saved'
      if (!current()) { return false }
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
      } else if (result.status === 'room') {
        if (result.paired) { setLink('') }
        setRoom(result)
        return saved
      } else {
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
    // Ссылку могут открыть повторно в той же вкладке после отказа.
    function loadInvitation() {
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
      void run({ op: 'list', token: pending })
    }
    const start = window.setTimeout(loadInvitation, 0)
    function onHashChange() {
      if (location.hash.startsWith('#join=')) {
        window.clearTimeout(start)
        loadInvitation()
        window.scrollTo(0, 0)
      }
    }
    // Повторный переход в Chromium может вызвать только popstate.
    // Читаем фрагмент до восстановления маршрута и убираем его до второго события.
    window.addEventListener('popstate', onHashChange, true)
    window.addEventListener('hashchange', onHashChange)
    return () => {
      window.removeEventListener('popstate', onHashChange, true)
      window.removeEventListener('hashchange', onHashChange)
      window.clearTimeout(start)
      invalidate()
    }
  }, [run])

  // Если вход изменился в соседней вкладке, нельзя подставлять прежние черты и ответы.
  const switched = room && room.viewerId !== list?.viewerId
  const id = switched ? undefined : room?.id
  useEffect(() => {
    if (!id || busy) { return }
    const refresh = () => {
      if (document.visibilityState === 'visible') { void run({ op: 'open', id }, true) }
    }
    const timer = setInterval(refresh, 10000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('online', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [id, busy, run])

  const back = () => run({ op: 'list', token: incoming || undefined })
  const move = async (action: Move) => {
    if (!room || offline || switched || busy) { return false }
    return (await run({ op: 'write', id: room.id, host: room.host, revision: room.revision, action })) === true
  }
  const errors: Record<string, string> = {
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
      <Hero description={room && !offline && !switched ? contexts[room.report.kind].summary : undefined} />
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
      {!room && (
        <Text>
          {tr(
            'У каждого свой аккаунт и 11 коротких вопросов. Вы сами выбираете, что показать. Баллы, ответы основного теста и закрытые шкалы останутся у вас.',
            'Use separate accounts and answer 11 short questions each. Choose what to show. Your scores, original test answers and private scales stay private.',
          )}
        </Text>
      )}
      {login && (
        <Box>
          <Text mb="3">
            {incoming
              ? tr(
                'Вас пригласили сравнить привычки. После входа вы сможете принять приглашение или отказаться.',
                'You’re invited to compare habits. After signing in you can accept or decline.',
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
                      <ContextPreview kind={list.invitation.kind} />
                      <Text>{tr('Сравнение доступно до', 'Available until')} {date(list.invitation.expires)}</Text>
                      <Text>
                        {tr(
                          'Принимайте ссылку только от знакомого человека. Он увидит, что вы присоединились. Ваши ответы откроются только после отдельного согласия обоих.',
                          'Accept only if you know the sender. They will see you joined. Answers require separate consent from both of you.',
                        )}
                      </Text>
                      <Wrap>
                        <Choice variant="solid" disabled={busy} onClick={() => run({ op: 'join', token: incoming })}>
                          {tr('Принять приглашение', 'Accept invitation')}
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
                {list.rooms.length > 0 && (
                  <>
                    <Title>{tr('Ваши сравнения', 'Your comparisons')}</Title>
                    {list.rooms.map((item) => (
                      <Choice
                        key={item.id}
                        disabled={busy}
                        onClick={() => run({ op: 'open', id: item.id })}
                      >
                        {item.paired
                          ? tr('Открыть', 'Open')
                          : tr('Ожидаем второго участника', 'Waiting for the other person')} ·{' '}
                        {contexts[item.kind].label} · {item.code} · {tr('до', 'until')} {date(item.expires)}
                      </Choice>
                    ))}
                  </>
                )}
                <Title>{tr('Какие отношения хотите обсудить?', 'Which relationship would you like to explore?')}</Title>
                <ContextPicker kind={kind} choose={setKind} />
                <Text>
                  {tr(
                    'У вас будет 30 дней с момента создания ссылки. Любой из вас может удалить сравнение раньше. Сохранённые копии у другого человека останутся.',
                    'The link starts a 30-day period. Either of you can delete the comparison sooner. Copies already saved by the other person will remain.',
                  )}
                </Text>
                <Box>
                  <Choice variant="solid" disabled={busy} onClick={() => run({ op: 'create', kind })}>
                    {tr('Создать приглашение', 'Create invitation')}
                  </Choice>
                </Box>
              </>
            )}
        </VStack>
      )}
      {room && list && !switched && (
        <VStack
          display={offline ? 'none' : undefined}
          key={[room.id, room.host, room.report.generation].join(':')}
          align="stretch"
          gap="5"
        >
          <Wrap align="center" justify="space-between">
            <Choice disabled={busy} onClick={back}>{tr('Все сравнения', 'All comparisons')}</Choice>
            <Text fontSize="sm">
              {contexts[room.report.kind].label} · {tr('до', 'until')} {date(room.expires)}
            </Text>
          </Wrap>
          {!room.paired
            ? (
              <>
                <Title>{tr('Отправьте ссылку лично', 'Send the link privately')}</Title>
                <Text>
                  {tr(
                    'Ссылка действует для одного человека. Убедитесь, что он вошёл в свой аккаунт. После подключения вы увидите общий код.',
                    'The link works once. Ask the recipient to use a separate account. A shared code will appear when they join.',
                  )}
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
            : room.report.other && room.report.mine
            ? !offline && <SharedReport room={room} move={move} busy={busy} />
            : room.report.ready
            ? (
              <>
                <Title>{tr('Ждём второго согласия', 'Waiting for the other person')}</Title>
                <Text>{tr('Ваш код для сверки', 'Your verification code')} · {room.report.code}</Text>
                <Choice
                  disabled={busy}
                  onClick={() => move({ type: 'withdraw' })}
                >
                  {tr('Отозвать ответы', 'Withdraw my answers')}
                </Choice>
              </>
            )
            : (
              <Interview
                suspended={offline}
                traits={room.report.kind === 'work' ? [] : list.traits}
                room={room}
                move={move}
                busy={busy}
              />
            )}
          <details>
            <summary>{tr('Завершить обмен и удалить данные', 'End sharing and delete data')}</summary>
            <Text my="3">
              {tr(
                'Сравнение, ответы на эти 11 вопросов и практика исчезнут у обоих. Исходные профили сохранятся. Снимки экрана отозвать нельзя.',
                'Both of you will lose this comparison, its 11 answers and practice. Original profiles stay intact. Screenshots cannot be recalled.',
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
