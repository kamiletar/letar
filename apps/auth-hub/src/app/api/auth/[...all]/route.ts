import { auth } from '@/lib/auth'
import { sessionReadyURL } from '@/lib/email-sign-in-paths'
import { toNextJsHandler } from 'better-auth/next-js'

const { GET: authGET, POST } = toNextJsHandler(auth)
export { POST }

export async function GET(request: Request) {
  const response = await authGET(request)
  const path = new URL(request.url).pathname.replace(/\/$/, '')
  if (path !== '/api/auth/magic-link/verify' && path !== '/api/auth/verify-email') {
    return response
  }
  const location = response.headers.get('Location')
  if (!location) {
    return response
  }
  const context = await auth.$context
  const origin = new URL(context.baseURL).origin
  const destination = URL.parse(location, origin)
  const hasSessionCookie = response.headers.getSetCookie()
    .some((value) => value.startsWith(`${context.authCookies.sessionToken.name}=`))
  if (!hasSessionCookie || destination?.origin !== origin) {
    return response
  }
  const headers = new Headers(response.headers)
  headers.set('Location', sessionReadyURL(origin, destination.toString()).toString())
  headers.set('Cache-Control', 'no-store')
  return new Response(response.body, { status: response.status, headers })
}
