import Link from 'next/link'

import { docs, guideGroups } from '../_content'

export function GuideNavigation({ slug, current }: { slug: string; current: string }) {
  const sectionLinks = (
    <>
      <Link className="sidebar-heading" href="/docs">Документация</Link>
      {guideGroups.map(({ label, slugs }) => (
        <div className="sidebar-group" key={label}>
          <p>{label}</p>
          <ul>
            {slugs.map((target) => {
              const doc = docs.find((item) => item.slug === target)
              if (!doc) { return null }

              return (
                <li key={target}>
                  <Link href={`/docs/${target}`} aria-current={target === slug ? 'page' : undefined}>
                    {doc.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </>
  )

  return (
    <aside className="doc-sidebar" key={slug}>
      <nav className="wide-guide-nav" aria-label="Разделы документации">{sectionLinks}</nav>
      <details className="compact-guide-nav">
        <summary>
          Все разделы <span className="current-guide">{current}</span>
        </summary>
        <nav aria-label="Разделы документации">{sectionLinks}</nav>
      </details>
    </aside>
  )
}
