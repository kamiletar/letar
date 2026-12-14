import { AdapterSwitcher } from '@/components/skin/adapter-switcher'
import { baseOptions } from '@/lib/layout.shared'
import { HomeLayout } from 'fumadocs-ui/layouts/home'
import type { ReactNode } from 'react'

export default async function Layout({ params, children }: { params: Promise<{ lang: string }>; children: ReactNode }) {
  const { lang } = await params

  return (
    <HomeLayout {...baseOptions(lang)}>
      <div className="mx-auto w-full max-w-3xl px-4 pt-4">
        <AdapterSwitcher locale={lang} />
      </div>
      {children}
    </HomeLayout>
  )
}
