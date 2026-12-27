import type { Metadata } from 'next'

import { GuideGroups } from '../_components/guide-groups'

export const metadata: Metadata = { title: 'Документация', alternates: { canonical: '/docs' } }

export default function DocsPage() {
  return (
    <section className="shell docs-index">
      <h1>Документация</h1>
      <GuideGroups heading="h2" />
    </section>
  )
}
