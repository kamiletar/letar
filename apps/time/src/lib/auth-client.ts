'use client'

import { type AuthClientWithOAuth, createAuthClientWithOAuth, createSignInWithLetarAuth } from '@letar/auth/client'
import { useCallback } from 'react'
import { localSessionDestination, SESSION_RETURN_PATH } from './session-return'

/**
 * Клиент авторизации для time
 *
 * Использует genericOAuth для входа через ключницу (letar-auth)
 */
export const authClient: AuthClientWithOAuth = createAuthClientWithOAuth()

export const { useSession } = authClient

export const sessionSyncClient = {
  useSession() {
    const { refetch, ...session } = useSession()
    // В Time проверка сессии опирается на подписанную cookie. Запрос в обход cookie ищет сессию в памяти обработчика.
    const refetchCookieSession = useCallback(() => refetch(), [refetch])
    return { ...session, refetch: refetchCookieSession }
  },
}

const signInThroughHub = createSignInWithLetarAuth(authClient)

/** Войти через Ключницу и вернуться на исходную страницу. */
export function signInWithLetarAuth(callbackURL = window.location.href) {
  const destination = localSessionDestination(callbackURL, window.location.origin)
  return signInThroughHub(`${SESSION_RETURN_PATH}?${new URLSearchParams({ next: destination })}`)
}
