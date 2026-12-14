export const GRANDSLAMCUP_SESSION_SCOPE = 'grandslamcup'
export const SESSION_RETURN_PATH = '/sign-in/complete'

export function localSessionDestination(value: string | string[] | undefined, origin: string) {
  const url = typeof value === 'string' && value ? URL.parse(value, origin) : null
  if (
    !url || url.origin !== origin || url.username || url.password || url.pathname.startsWith('//')
    || url.pathname.replace(/\/$/, '') === SESSION_RETURN_PATH
  ) {
    return '/'
  }
  return url.pathname + url.search + url.hash
}
