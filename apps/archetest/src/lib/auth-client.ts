'use client'

import { type AuthClientWithOAuth, createAuthClientWithOAuth, createSignInWithLetarAuth } from '@letar/auth/client'

import { toaster } from '@/app/_components/ui/toaster'
import { localSessionDestination, SESSION_RETURN_PATH } from './session-return'

/**
 * Клиент авторизации для archetest
 *
 * Использует genericOAuth для входа через ключницу (letar-auth)
 */
export const authClient: AuthClientWithOAuth = createAuthClientWithOAuth()

export const { useSession, signOut } = authClient

/**
 * Войти через ключницу.
 * При ошибке показывает toast пользователю.
 * Возвращает строку ошибки или null при успехе (redirect).
 */
const signInThroughHub = createSignInWithLetarAuth(authClient, {
  onError: (message) => toaster.create({ type: 'error', title: message }),
})

export function signInWithLetarAuth(callbackURL = window.location.pathname + window.location.search) {
  const destination = localSessionDestination(callbackURL, window.location.origin)
  return signInThroughHub(`${SESSION_RETURN_PATH}?${new URLSearchParams({ next: destination })}`)
}
