import { AdapterSwitcher } from '@/components/skin/adapter-switcher'
import { source } from '@/lib/source'
import { getMDXComponents } from '@/mdx-components'
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

type PageProps = { params: Promise<{ lang: string; slug?: string[] }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang, slug } = await params
  const page = source.getPage(slug, lang)
  if (!page) {
    notFound()
  }

  return {
    title: page.data.title,
    description: page.data.description,
    alternates: {
      canonical: page.url,
      languages: { en: source.getPage(slug, 'en')?.url, ru: source.getPage(slug, 'ru')?.url },
    },
  }
}

export default async function Page({ params }: PageProps) {
  const { lang, slug } = await params
  const page = source.getPage(slug, lang)

  if (!page) {
    notFound()
  }

  const Mdx = page.data.body

  return (
    <DocsPage toc={page.data.toc}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <AdapterSwitcher locale={lang} />
      <DocsBody>
        <Mdx components={getMDXComponents()} />
      </DocsBody>
    </DocsPage>
  )
}

export function generateStaticParams() {
  return source.generateParams()
}
