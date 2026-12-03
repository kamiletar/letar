import type { Metadata } from 'next'
import Link from 'next/link'

import { docs } from '../_content'

export const metadata: Metadata = { title: 'Документация' }

export default function DocsPage() {
  return (
    <section className="shell docs-index">
      <h1>Документация</h1>
      <div className="guide-grid">
        {docs.map((doc) => (
          <Link className="guide-card" href={`/docs/${doc.slug}`} key={doc.slug}>
            <span className="guide-arrow" aria-hidden="true">↗</span>
            <h2>{doc.label}</h2>
            <p>{doc.description}</p>
          </Link>
        ))}
      </div>
    </section>
  )
}
