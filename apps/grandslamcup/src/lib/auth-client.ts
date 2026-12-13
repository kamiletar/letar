'use client'

import { type AuthClientWithOAuth, createAuthClientWithOAuth, createSignInWithLetarAuth } from '@letar/auth/client'

import { logoutAction } from '@/app/_actions/auth.actions'
import { toaster } from '@/app/_components/ui/toaster'
import { notifyAuthSessionChanged } from '@letar/email-auth/next'
import { GRANDSLAMCUP_SESSION_SCOPE, localSessionDestination, SESSION_RETURN_PATH } from './session-return'

/**
 * Клиент авторизации для Grand Slam Cup
 *
 * Использует genericOAuth для входа через ключницу (letar-auth)
 */
export const authClient: AuthClientWithOAuth = createAuthClientWithOAuth()

export const { useSession, signOut } = authClient

/**
 * Войти через ключницу.
 *
 * Если callbackURL не передан — автоматически используется текущий URL страницы
 * (pathname + search + hash), чтобы после логина пользователь вернулся туда, откуда
 * кликнул «Войти». При ошибке показывает toast пользователю.
 * Возвращает строку ошибки или null при успехе (redirect).
 */
const signInThroughHub = createSignInWithLetarAuth(authClient, {
  onError: (message) => toaster.create({ type: 'error', title: message }),
})

export function signInWithLetarAuth(callbackURL = window.location.href) {
  const destination = localSessionDestination(callbackURL, window.location.origin)
  const search = new URLSearchParams({ next: destination })
  return signInThroughHub(`${SESSION_RETURN_PATH}?${search}`)
}

export async function signOutThroughLetarAuth() {
  try {
    const destination = await logoutAction()
    notifyAuthSessionChanged(GRANDSLAMCUP_SESSION_SCOPE)
    window.location.assign(destination)
  } catch {
    toaster.create({ type: 'error', title: 'Не удалось выйти. Попробуйте ещё раз.' })
  }
}
