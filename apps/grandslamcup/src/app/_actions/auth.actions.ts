'use server'

import { auth } from '@/lib/auth'
import { headers } from 'next/headers'

export async function logoutAction() {
  const issuer = process.env.BETTER_AUTH_OIDC_ISSUER
  const clientId = process.env.OIDC_CLIENT_ID
  const origin = new URL((await auth.$context).baseURL).origin
  const returnTo = new URL('/sign-in', origin)
  const destination = issuer && clientId ? new URL('/api/auth/oauth2/end-session', issuer) : returnTo

  if (issuer && clientId) {
    destination.searchParams.set('client_id', clientId)
    destination.searchParams.set('post_logout_redirect_uri', returnTo.href)
  }

  await auth.api.signOut({ headers: await headers() })
  return destination.href
}
