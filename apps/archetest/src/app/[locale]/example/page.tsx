import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getPublicPageMetadata } from '../_lib/public-page-metadata'
import { ExampleView } from './_components/example-view'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'example' })
  return getPublicPageMetadata('/example', locale, t('metaTitle'), t('description'))
}

export default async function ExamplePage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ExampleView />
}
