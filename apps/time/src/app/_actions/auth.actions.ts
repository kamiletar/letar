'use server'

import { auth } from '@/lib/auth'
import { headers } from 'next/headers'

export async function getLogoutTarget() {
  const issuer = process.env.BETTER_AUTH_OIDC_ISSUER
  const baseURL = process.env.BETTER_AUTH_URL
  const hubOrigin = issuer && new URL(issuer).origin
  const timeOrigin = baseURL && new URL(baseURL).origin

  if (hubOrigin === 'https://auth.letar.best' && timeOrigin === 'https://time.letar.best') {
    return { hubSignOut: new URL('/api/session/time-sign-out', hubOrigin).href, returnTo: '/' }
  }

  // Для других окружений сохраняем стандартный OIDC-выход.
  const clientId = process.env.OIDC_CLIENT_ID
  if (!issuer || !clientId || !baseURL) {
    return { hubSignOut: null, returnTo: '/' }
  }

  const destination = new URL('/api/auth/oauth2/end-session', issuer)
  destination.searchParams.set('client_id', clientId)
  destination.searchParams.set('post_logout_redirect_uri', new URL('/', baseURL).href)
  return { hubSignOut: null, returnTo: destination.href }
}

export async function logoutAction() {
  await auth.api.signOut({ headers: await headers() })
}
