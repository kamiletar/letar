export function getPublicPagePaths(path: string) {
  return { ru: path, en: path === '/' ? '/en' : `/en${path}` }
}

export function getPublicPageAlternates(path: string, locale: string) {
  const languages = getPublicPagePaths(path)
  return { canonical: languages[locale === 'en' ? 'en' : 'ru'], languages }
}
