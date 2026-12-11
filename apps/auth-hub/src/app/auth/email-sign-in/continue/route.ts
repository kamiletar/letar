import { auth } from '@/lib/auth'
import {
  continueEmailSignInOidc,
  readBoundEmailSignInContinuation,
  readEmailSignInOidcQuery,
} from '@/lib/email-sign-in-continuation'
import { type NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const context = await auth.$context
  const session = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true } })
  const target = session && readBoundEmailSignInContinuation(request.nextUrl, session.session.id, context.secret)
  const signed = target && await readEmailSignInOidcQuery(target, context.secret)
  const destination = signed && session && continueEmailSignInOidc(signed, session.session.createdAt)
  const response = NextResponse.redirect(new URL(destination || '/sign-in?error=OIDC_RESTART', context.baseURL))
  response.headers.set('Cache-Control', 'no-store')
  response.headers.set('Referrer-Policy', 'no-referrer')
  return response
}
