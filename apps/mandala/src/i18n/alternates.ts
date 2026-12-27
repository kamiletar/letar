import { routing } from './routing'

/** В режиме as-needed префикс есть только у языков, отличных от основного. */
export function buildLocaleAlternates(href: string, locale: string) {
  const languages: Record<string, string> = Object.fromEntries(
    routing.locales.map((language) => [
      language,
      language === routing.defaultLocale ? href : `/${language}${href === '/' ? '' : href}`,
    ]),
  )
  languages['x-default'] = languages[routing.defaultLocale]

  return { canonical: languages[locale] ?? languages['x-default'], languages }
}
