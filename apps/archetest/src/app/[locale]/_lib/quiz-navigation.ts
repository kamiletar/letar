/** Авторизация общая для локалей; якорь указывает экран возврата внутри полного теста. */
export function getQuizSignInHref(locale: string, screen: 'guidance' | 'results' | 'saved-result'): string {
  const callbackURL = `${locale === 'ru' ? '' : '/en'}/test#quiz-${screen}`
  return `/sign-in?callbackURL=${encodeURIComponent(callbackURL)}`
}

export function legacyEntryTarget(pathname: string, hash: string): string | null {
  if (pathname !== '/' && pathname !== '/en') { return null }
  const prefix = pathname === '/en' ? pathname : ''
  if (hash === '#my-profile') { return prefix + '/profile' }
  if (hash === '#quiz-guidance' || hash === '#quiz-results' || hash === '#quiz-saved-result') {
    return prefix + '/test' + hash
  }
  return null
}
