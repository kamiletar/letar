import Link from 'next/link'

import { docs, guideGroups } from '../_content'

export function GuideGroups({ heading }: { heading: 'h2' | 'h3' }) {
  const Heading = heading
  const CardHeading = heading === 'h2' ? 'h3' : 'h4'

  return guideGroups.map(({ label, slugs }) => (
    <section className="guide-group" key={label}>
      <Heading>{label}</Heading>
      <div className="guide-grid">
        {slugs.map((slug) => {
          const doc = docs.find((item) => item.slug === slug)
          if (!doc) { return null }

          return (
            <Link className="guide-card" href={`/docs/${doc.slug}`} key={doc.slug}>
              <CardHeading>{doc.label}</CardHeading>
              <p>{doc.description}</p>
            </Link>
          )
        })}
      </div>
    </section>
  ))
}
