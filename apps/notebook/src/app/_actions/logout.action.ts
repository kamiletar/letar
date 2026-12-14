'use server'

import { auth } from '@/lib/auth'
import { headers } from 'next/headers'

export async function logoutAction(): Promise<string> {
  const issuer = process.env.BETTER_AUTH_OIDC_ISSUER ?? process.env.OIDC_DISCOVERY_URL
  const clientId = process.env.OIDC_CLIENT_ID
  const baseURL = process.env.BETTER_AUTH_URL
  let destination = '/login'

  if (issuer && clientId && baseURL) {
    const url = new URL('/api/auth/oauth2/end-session', issuer)
    url.searchParams.set('client_id', clientId)
    url.searchParams.set('post_logout_redirect_uri', new URL('/', baseURL).href)
    destination = url.href
  }

  await auth.api.signOut({ headers: await headers() })
  return destination
}
