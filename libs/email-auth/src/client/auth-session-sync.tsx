'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { listenForAuthSessionChanges, notifyAuthSessionChanged } from './session-change-channel'

const INITIAL_RETRY_MS = 1_000
const MAX_RETRY_MS = 30_000

interface SessionSyncClient {
  useSession: () => {
    data: { session: { id: string }; user: { id: string } } | null
    isPending: boolean
    isRefetching: boolean
    error: unknown
    refetch: (params: { query: { disableCookieCache: boolean } }) => Promise<void>
  }
}

export interface AuthSessionSyncProps {
  /** Передавай тот же экземпляр, которым пользуются потребители сессии. */
  authClient: SessionSyncClient
  /** Стабильный идентификатор приложения. Должен совпадать с идентификатором отправителя. */
  scope: string
  /** Обновление клиентских запросов, привязанных к пользователю. */
  onSessionChange?: () => void
}

function readStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number') {
    return error.status
  }
  return undefined
}

/**
 * Монтируется один раз в клиентском провайдере приложения. Подписка обновляет общий
 * клиент Better Auth, а при смене сессии перезапрашивает серверные компоненты.
 */
export function AuthSessionSync({ authClient, scope, onSessionChange }: AuthSessionSyncProps): null {
  const router = useRouter()
  const { data, isPending, isRefetching, error, refetch } = authClient.useSession()
  const confirmedIdentity = useRef<string | null | undefined>(undefined)
  const signalBeforeInitialRead = useRef(false)
  const requestRefetch = useRef<(() => void) | null>(null)
  const nextRetryMs = useRef(INITIAL_RETRY_MS)

  useEffect(() => {
    let queueTimer: number | undefined

    function schedule() {
      if (queueTimer !== undefined || !window.navigator.onLine) {
        return
      }
      // Объединяем соседние сигналы. Если уже идёт проверка, Better Auth отменит её
      // при следующем refetch, чтобы опоздавший ответ не заменил актуальную сессию.
      queueTimer = window.setTimeout(() => {
        queueTimer = undefined
        void refetch({ query: { disableCookieCache: true } })
      }, 0)
    }

    function onSignal() {
      signalBeforeInitialRead.current = confirmedIdentity.current === undefined
      schedule()
    }

    function onVisible() {
      if (document.visibilityState === 'visible') {
        onSignal()
      }
    }

    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        onSignal()
      }
    }

    requestRefetch.current = schedule
    const unlisten = listenForAuthSessionChanges(scope, onSignal)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onSignal)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      requestRefetch.current = null
      window.clearTimeout(queueTimer)
      unlisten()
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onSignal)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [refetch, scope])

  const identity = data ? JSON.stringify([data.user.id, data.session.id]) : null
  const status = readStatus(error)

  useEffect(() => {
    if (isPending || isRefetching) {
      return undefined
    }
    if (!error || status === 401) {
      nextRetryMs.current = INITIAL_RETRY_MS
      return undefined
    }
    if (status && status !== 408 && status !== 429 && status < 500) {
      return undefined
    }
    const retry = window.setTimeout(() => requestRefetch.current?.(), nextRetryMs.current)
    nextRetryMs.current = Math.min(nextRetryMs.current * 2, MAX_RETRY_MS)
    return () => window.clearTimeout(retry)
  }, [error, isPending, isRefetching, status])

  useEffect(() => {
    if (isPending || isRefetching || (error && status !== 401)) {
      return
    }
    const next = status === 401 ? null : identity
    const previous = confirmedIdentity.current
    const refreshInitialSnapshot = previous === undefined && signalBeforeInitialRead.current
    signalBeforeInitialRead.current = false
    confirmedIdentity.current = next
    if (refreshInitialSnapshot || (previous !== undefined && previous !== next)) {
      router.refresh()
      onSessionChange?.()
    }
  }, [error, identity, isPending, isRefetching, onSessionChange, router, status])

  return null
}

/** Установи на странице возврата после подтверждённой установки cookie на сервере. */
export function AuthSessionChangeSignal({ scope }: { scope: string }): null {
  const announcedScope = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (announcedScope.current === scope) {
      return
    }
    announcedScope.current = scope
    notifyAuthSessionChanged(scope)
  }, [scope])
  return null
}
