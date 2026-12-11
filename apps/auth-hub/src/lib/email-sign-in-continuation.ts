import { verifyOAuthQueryParams } from '@better-auth/oauth-provider'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { EMAIL_SIGN_IN_OIDC_PATH, OIDC_AUTHORIZE_PATH } from './email-sign-in-paths'

const COMPLETION_PARAM = 'letar_completion'

/** Подписанная выдача oauth-provider. Провайдер проверил client_id и redirect_uri до показа входа. */
export async function readEmailSignInOidcQuery(target: URL, secret: string) {
  if (target.pathname !== EMAIL_SIGN_IN_OIDC_PATH || target.hash) {
    return null
  }
  const { searchParams } = target
  const issuedAt = Number(searchParams.get('ba_iat'))
  if (
    !Number.isSafeInteger(issuedAt) || issuedAt <= 0 || !searchParams.get('client_id')
    || !searchParams.get('redirect_uri') || searchParams.get('response_type') !== 'code'
    || !await verifyOAuthQueryParams(searchParams.toString(), secret)
  ) {
    return null
  }
  return { searchParams, issuedAt }
}

/** Возобновляем только после новой сессии, сохраняя state, PKCE и остальные параметры запроса. */
export function continueEmailSignInOidc(
  signed: { searchParams: URLSearchParams; issuedAt: number },
  sessionCreatedAt: Date,
) {
  if (sessionCreatedAt.getTime() < signed.issuedAt) {
    return null
  }

  const params = new URLSearchParams(signed.searchParams)
  for (const key of ['sig', 'exp', 'ba_iat', 'ba_param', 'ba_pl', 'max_age']) {
    params.delete(key)
  }
  const remainingPrompts = params.get('prompt')?.split(' ').filter((prompt) =>
    prompt !== 'login' && prompt !== 'create'
  )
  if (remainingPrompts?.length) {
    params.set('prompt', remainingPrompts.join(' '))
  } else {
    params.delete('prompt')
  }
  return `${OIDC_AUTHORIZE_PATH}?${params}`
}
function sessionTicket(target: URL, sessionId: string, secret: string) {
  return createHmac('sha256', secret)
    .update(JSON.stringify(['auth-hub-email-sign-in', sessionId, target.pathname, target.searchParams.toString()]))
    .digest('base64url')
}

export function bindEmailSignInContinuation(target: URL, sessionId: string, secret: string) {
  const result = new URL(target)
  result.searchParams.set(COMPLETION_PARAM, sessionTicket(target, sessionId, secret))
  return result
}

export function readBoundEmailSignInContinuation(target: URL, sessionId: string, secret: string) {
  const query = new URL(target)
  const values = query.searchParams.getAll(COMPLETION_PARAM)
  query.searchParams.delete(COMPLETION_PARAM)
  const [ticket] = values
  const expected = sessionTicket(query, sessionId, secret)
  if (
    values.length !== 1 || !ticket || !/^[A-Za-z0-9_-]{43}$/.test(ticket)
    || !timingSafeEqual(Buffer.from(ticket), Buffer.from(expected))
  ) {
    return null
  }
  return query
}
