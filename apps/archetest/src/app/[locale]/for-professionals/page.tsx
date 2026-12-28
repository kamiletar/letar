import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PROFILE_SCALE_COUNT } from '../_data/bank-stats'
import { getPublicPageMetadata } from '../_lib/public-page-metadata'
import { ForProfessionalsView } from './_components/for-professionals-view'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const tm = await getTranslations({ locale, namespace: 'forProfessionals.meta' })
  const title = tm('title')
  const description = tm('description', { coreScales: PROFILE_SCALE_COUNT })

  return getPublicPageMetadata('/for-professionals', locale, title, description, 'article')
}

/**
 * Страница «Если вы психолог» — руководство для клинических специалистов.
 * Содержимое вынесено в `ForProfessionalsView`.
 */
export default function ForProfessionalsPage({ params }: { params: Promise<{ locale: string }> }) {
  return <ForProfessionalsContent params={params} />
}

async function ForProfessionalsContent({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  return <ForProfessionalsView locale={locale} />
}
