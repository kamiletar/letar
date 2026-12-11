import { auth } from '@/lib/auth'
import { localSessionDestination } from '@/lib/session-return'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { ReturnWithSession } from './return-with-session'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function SignInCompletePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } })
  if (!session) {
    redirect('/sign-in')
  }
  const origin = new URL((await auth.$context).baseURL).origin
  const destination = localSessionDestination((await searchParams).next, origin)
  return <ReturnWithSession destination={destination} />
}
