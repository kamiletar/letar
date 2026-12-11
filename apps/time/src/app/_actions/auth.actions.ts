'use server'

import { auth } from '@/lib/auth'
import { headers } from 'next/headers'

/**
 * Server Action для выхода из системы.
 *
 * Закрывает локальную сессию и возвращает адрес выхода из Ключницы.
 * Клиент сообщает вкладкам об изменении сессии перед переходом на этот адрес.
 */
export async function logoutAction(): Promise<string> {
  const issuer = process.env.BETTER_AUTH_OIDC_ISSUER
  const clientId = process.env.OIDC_CLIENT_ID
  const baseURL = process.env.BETTER_AUTH_URL
  const destination = issuer && clientId && baseURL ? new URL('/api/auth/oauth2/end-session', issuer) : null
  if (destination && clientId && baseURL) {
    destination.searchParams.set('client_id', clientId)
    destination.searchParams.set('post_logout_redirect_uri', new URL('/', baseURL).href)
  }

  await auth.api.signOut({ headers: await headers() })
  return destination?.href ?? '/'
}
