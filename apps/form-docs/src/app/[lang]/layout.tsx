import { DocumentShell } from '../document-shell'
export { metadata } from '../document-shell'
import { Providers } from '@/components/providers'
import { i18n } from '@/lib/i18n'
import { i18nUI } from '@/lib/layout.shared'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

export default async function LangLayout({
  params,
  children,
}: {
  params: Promise<{ lang: string }>
  children: ReactNode
}) {
  const { lang } = await params

  if (!i18n.languages.some((locale) => locale === lang)) { notFound() }
  return (
    <DocumentShell lang={lang}>
      <Providers i18n={i18nUI.provider(lang)}>{children}</Providers>
    </DocumentShell>
  )
}
