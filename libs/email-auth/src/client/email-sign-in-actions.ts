'use client'

export type EmailSignInResult<Data = object> = ({ ok: true } & Data) | { ok: false; code?: string }

export interface EmailSignInLink {
  challengeId: string
  token: string
}

export interface EmailSignInActions {
  request: (email: string, callbackURL?: string) => Promise<EmailSignInResult>
  resend: () => Promise<EmailSignInResult>
  confirmCode: (code: string) => Promise<EmailSignInResult<{ callbackURL: string }>>
  confirmLink: (link: EmailSignInLink) => Promise<EmailSignInResult<{ callbackURL: string }>>
}

/** Создаёт вызовы для Better Auth, установленного на текущем origin. */
export function createEmailSignInActions(basePath = '/api/auth'): EmailSignInActions {
  const path = basePath.replace(/\/$/, '')
  if (!/^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(path)) {
    throw new Error('Путь API входа должен быть локальным')
  }

  async function post(endpoint: string, body: object): Promise<EmailSignInResult<{ callbackURL?: string }>> {
    try {
      const response = await fetch(`${path}/email-sign-in/${endpoint}`, {
        method: 'POST',
        credentials: 'same-origin',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result: { ok?: boolean; callbackURL?: string; code?: string } = await response.json().catch(() => ({}))
      if (!response.ok) {
        return { ok: false, code: result?.code ?? (response.status === 429 ? 'TOO_MANY_REQUESTS' : undefined) }
      }
      return result?.ok === true || typeof result?.callbackURL === 'string'
        ? { ok: true, callbackURL: result.callbackURL }
        : { ok: false }
    } catch {
      return { ok: false }
    }
  }

  async function complete(body: { code: string } | EmailSignInLink): Promise<
    EmailSignInResult<{ callbackURL: string }>
  > {
    const result = await post('complete', body)
    if (!result.ok) {
      return result
    }
    if (!result.callbackURL) {
      return { ok: false }
    }
    let target: URL
    try {
      target = new URL(result.callbackURL, window.location.origin)
    } catch {
      return { ok: false }
    }
    return target && target.origin === window.location.origin && !target.username && !target.password
      ? { ok: true, callbackURL: target.href }
      : { ok: false }
  }

  return {
    request: (email, callbackURL) => post('start', { email, callbackURL }),
    resend: () => post('resend', {}),
    confirmCode: (code) => complete({ code }),
    confirmLink: complete,
  }
}

export function readEmailSignInLink(hash: string): EmailSignInLink | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const [challengeId, extraId] = params.getAll('challengeId')
  const [token, extraToken] = params.getAll('token')
  const opaque = /^[a-zA-Z0-9_-]{43}$/
  return challengeId && token && opaque.test(challengeId) && opaque.test(token)
      && extraId === undefined && extraToken === undefined
    ? { challengeId, token }
    : null
}
