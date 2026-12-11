export const EMAIL_SIGN_IN_OIDC_PATH = '/auth/email-sign-in/continue'
export const OIDC_AUTHORIZE_PATH = '/api/auth/oauth2/authorize'

export function sessionReadyURL(origin: string, destination: string) {
  const result = new URL('/sign-in/complete', origin)
  result.searchParams.set('next', destination)
  return result
}

export function isLocalEmailSignInPage(target: URL) {
  return !/^\/(?:api|auth)(?:\/|$)/i.test(target.pathname) && !target.pathname.includes('%')
}

export function emailSignInCallback(callback: string, origin: string) {
  const parsed = URL.parse(callback, origin)
  if (!parsed || parsed.origin !== origin || parsed.username || parsed.password) {
    return '/'
  }
  if (parsed.pathname === OIDC_AUTHORIZE_PATH || parsed.pathname === EMAIL_SIGN_IN_OIDC_PATH) {
    return `${EMAIL_SIGN_IN_OIDC_PATH}${parsed.search}`
  }
  return isLocalEmailSignInPage(parsed) ? parsed.toString() : '/'
}
