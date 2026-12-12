import { auth } from '@/lib/auth'
import { sessionReadyURL } from '@/lib/email-sign-in-paths'
import { toNextJsHandler } from 'better-auth/next-js'

const { GET: authGET, POST: authPOST } = toNextJsHandler(auth)

export async function POST(request: Request) {
  const response = await authPOST(request)
  const path = new URL(request.url).pathname.replace(/\/$/, '')
  if (path !== '/api/auth/oauth2/end-session/confirm' || request.headers.get('Sec-Fetch-Mode') !== 'navigate') {
    return response
  }

  const location = response.headers.get('Location')
  const destination = location && URL.parse(location)
  if (
    response.status < 300 || response.status >= 400
    || !destination || (destination.protocol !== 'https:' && destination.protocol !== 'http:')
  ) {
    return response
  }

  // Адрес проверен провайдером при подтверждении. Переход из нового документа
  // позволяет Chromium сохранить form-action 'self' на странице с формой.
  const href = destination.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const headers = new Headers(response.headers)
  headers.delete('Location')
  headers.delete('Content-Length')
  headers.set('Content-Type', 'text/html; charset=utf-8')
  headers.set('Cache-Control', 'no-store')
  headers.set(
    'Content-Security-Policy',
    "default-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
  )
  headers.set('Referrer-Policy', 'no-referrer')
  headers.set('X-Content-Type-Options', 'nosniff')

  return new Response(
    `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Выход выполнен</title><meta http-equiv="refresh" content="0;url=${href}"></head><body><main><p>Выход выполнен.</p><a href="${href}">Вернуться в приложение</a></main></body></html>`,
    { headers },
  )
}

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
