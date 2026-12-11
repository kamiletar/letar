'use server'

import { auth } from '@/lib/auth'
import { resolveLoginEmail } from '@/lib/resolve-login-email'
import { headers } from 'next/headers'
import { z } from 'zod/v4'

export async function checkEmailSignInSession(email: string) {
  if (!z.email().max(254).safeParse(email).success) {
    return false
  }
  const session = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } })
  if (!session?.user.emailVerified) {
    return false
  }
  const { email: recipient } = await resolveLoginEmail(email)
  return session.user.email.toLowerCase() === recipient.toLowerCase()
}
