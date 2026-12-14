export const TIME_SESSION_SCOPE = 'time'
export const SESSION_RETURN_PATH = '/sign-in/complete'

export function localSessionDestination(value: string | string[] | undefined, origin: string) {
  const url = typeof value === 'string' && value ? URL.parse(value, origin) : null
  if (
    !url || url.origin !== origin || url.username || url.password || url.pathname.startsWith('//')
    || /(?:^|\/)sign-in(?:\/complete)?\/?$/.test(url.pathname)
  ) {
    return '/'
  }
  return url.pathname + url.search + url.hash
}
