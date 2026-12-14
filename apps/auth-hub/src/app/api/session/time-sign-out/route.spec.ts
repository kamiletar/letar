import { afterEach, describe, expect, it, vi } from 'vitest'
import { OPTIONS, POST } from './route'

const { signOut } = vi.hoisted(() => ({ signOut: vi.fn() }))
vi.mock('@/lib/auth', () => ({ auth: { api: { signOut } } }))

const hub = 'https://auth.letar.best'
const time = 'https://time.letar.best'

function request(method: string, headers: HeadersInit = {}) {
  return new Request(hub + '/api/session/time-sign-out', { method, headers })
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('выход из Ключницы с панели Time', () => {
  it('разрешает запрос с cookie только точному origin Time', () => {
    vi.stubEnv('BETTER_AUTH_URL', hub)
    const response = OPTIONS(request('OPTIONS', { Origin: time }))
    expect(response.status).toBe(204)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(time)
    expect(response.headers.get('Access-Control-Allow-Credentials')).toBe('true')
    expect(response.headers.get('Access-Control-Allow-Methods')).toBe('POST')
    expect(response.headers.get('Access-Control-Allow-Headers')).toBe('X-Time-Sign-Out')
    expect(signOut).not.toHaveBeenCalled()
  })

  it.each([undefined, 'null', 'https://time.letar.best.example.com', 'http://localhost:3013'])(
    'отклоняет origin %s до обращения к сессии',
    async (origin) => {
      vi.stubEnv('BETTER_AUTH_URL', hub)
      const headers = new Headers({ 'X-Time-Sign-Out': '1', Cookie: 'session=example' })
      if (origin) {
        headers.set('Origin', origin)
      }
      expect(OPTIONS(request('OPTIONS', headers)).headers.has('Access-Control-Allow-Origin')).toBe(false)
      expect((await POST(request('POST', headers))).status).toBe(403)
      expect(signOut).not.toHaveBeenCalled()
    },
  )

  it('отклоняет POST без заголовка, требующего preflight', async () => {
    vi.stubEnv('BETTER_AUTH_URL', hub)
    expect((await POST(request('POST', { Origin: time }))).status).toBe(403)
    expect(signOut).not.toHaveBeenCalled()
  })

  it('закрывает сессию по cookie браузера и передаёт все удаления cookie', async () => {
    vi.stubEnv('BETTER_AUTH_URL', hub)
    const cookies = ['session=; Path=/; Max-Age=0', 'session_data=; Path=/; Max-Age=0']
    const authHeaders = new Headers()
    cookies.forEach((cookie) => authHeaders.append('Set-Cookie', cookie))
    signOut.mockResolvedValue(new Response(null, { headers: authHeaders }))

    const response = await POST(request('POST', {
      Origin: time,
      'X-Time-Sign-Out': '1',
      Cookie: 'session=example',
    }))

    expect(signOut).toHaveBeenCalledWith({
      headers: new Headers({ Cookie: 'session=example' }),
      asResponse: true,
    })
    expect(response.status).toBe(204)
    expect(response.headers.getSetCookie()).toEqual(cookies)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(time)
  })
})
