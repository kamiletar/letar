import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { HomeHero } from './_components/home-hero'
import { HomeReading } from './_components/home-reading'
import { LegacyEntryRedirect } from './_components/legacy-entry-redirect'
import { readHomeProgress } from './_lib/home-progress'
import { getPublicPageAlternates } from './_lib/public-page-urls'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'home' })
  const title = t('metaTitle')
  const description = t('metaDescription')
  return {
    title: { absolute: title },
    description,
    alternates: getPublicPageAlternates('/', locale),
    openGraph: { title, description, type: 'website' },
  }
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const data = await readHomeProgress()
  return (
    <main id="archetest-landing">
      <LegacyEntryRedirect />
      <HomeHero key={data.userId ?? 'guest'} data={data} />
      <HomeReading />
    </main>
  )
}
