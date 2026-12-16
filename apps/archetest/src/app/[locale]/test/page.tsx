import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'
import { TestEntry } from '../_components/test-entry'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function TestPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <TestEntry />
}
