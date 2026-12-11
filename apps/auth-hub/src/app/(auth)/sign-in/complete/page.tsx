import { auth } from '@/lib/auth'
import { isLocalEmailSignInPage, OIDC_AUTHORIZE_PATH } from '@/lib/email-sign-in-paths'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { ReturnWithHubSession } from './return-with-hub-session'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function SignInCompletePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } })
  if (!session) {
    redirect('/sign-in')
  }
  const { next = '/' } = await searchParams
  const origin = new URL((await auth.$context).baseURL).origin
  const destination = URL.parse(next, origin)
  const safe = destination?.origin === origin && !destination.username && !destination.password
    && destination.pathname.replace(/\/$/, '') !== '/sign-in/complete'
    && (destination.pathname === OIDC_AUTHORIZE_PATH || isLocalEmailSignInPage(destination))
  return <ReturnWithHubSession destination={safe ? destination.toString() : '/'} />
}
