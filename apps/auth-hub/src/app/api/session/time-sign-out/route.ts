import { auth } from '@/lib/auth'

function allowedOrigin(request: Request) {
  const origin = request.headers.get('Origin')
  const hubOrigin = URL.parse(process.env.BETTER_AUTH_URL ?? '')?.origin
  return hubOrigin === 'https://auth.letar.best' && origin === 'https://time.letar.best' ? origin : null
}

function corsHeaders(origin: string) {
  return new Headers({
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  })
}

export function OPTIONS(request: Request) {
  const origin = allowedOrigin(request)
  if (!origin) {
    return new Response(null, { status: 403, headers: { Vary: 'Origin' } })
  }

  const headers = corsHeaders(origin)
  headers.set('Access-Control-Allow-Methods', 'POST')
  headers.set('Access-Control-Allow-Headers', 'X-Time-Sign-Out')
  return new Response(null, { status: 204, headers })
}

export async function POST(request: Request) {
  const origin = allowedOrigin(request)
  // Точное совпадение Origin и служебный заголовок исключают выход через чужую форму.
  if (!origin || request.headers.get('X-Time-Sign-Out') !== '1') {
    return new Response(null, { status: 403, headers: { Vary: 'Origin' } })
  }

  // Передаём только cookie Ключницы. Выход относится к текущему браузеру.
  const response = await auth.api.signOut({
    headers: new Headers({ Cookie: request.headers.get('Cookie') ?? '' }),
    asResponse: true,
  })
  const headers = corsHeaders(origin)
  for (const cookie of response.headers.getSetCookie()) {
    headers.append('Set-Cookie', cookie)
  }
  return new Response(null, { status: response.ok ? 204 : response.status, headers })
}
