import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { getPublicPageAlternates } from './public-page-urls'

export async function getPublicPageMetadata(
  path: string,
  locale: string,
  title: string,
  description: string,
  type: 'website' | 'article' = 'website',
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'meta' })
  const alternates = getPublicPageAlternates(path, locale)
  return {
    title,
    description,
    alternates,
    openGraph: {
      title,
      description,
      url: alternates.canonical,
      siteName: t('siteName'),
      locale: locale === 'ru' ? 'ru_RU' : 'en_US',
      type,
    },
  }
}
