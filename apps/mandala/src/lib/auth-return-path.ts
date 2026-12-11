import type { Locale } from '@/i18n/routing'

export function localAuthReturnPath(value: string | string[] | undefined, locale: Locale): string {
  const fallback = locale === 'en' ? '/en' : '/'
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return fallback
  }
  const origin = 'https://mandala.invalid'
  const url = URL.parse(value, origin)
  return url?.origin === origin && !url.pathname.startsWith('//') ? url.pathname + url.search + url.hash : fallback
}

export function oauthReturnPath(callback: string, locale: Locale) {
  const prefix = locale === 'en' ? '/en' : ''
  const query = new URLSearchParams({ callbackUrl: localAuthReturnPath(callback, locale) })
  return `${prefix}/sign-in/complete?${query}`
}
