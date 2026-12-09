import { SiteFooter, SiteHeader } from '@/app/_components/site-chrome'
import { projects } from '@/app/projects'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

type ProjectPageProps = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params
  const project = projects.find((item) => item.slug === slug)
  return project ? { title: project.title, description: project.description } : {}
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params
  const index = projects.findIndex((project) => project.slug === slug)
  const project = projects[index]
  if (!project) { notFound() }
  const next = projects[(index + 1) % projects.length]!

  return (
    <>
      <SiteHeader />
      <main id="main" className="project-detail">
        <div className="frame">
          <Link className="text-link detail-back" href="/#portfolio">← К портфолио</Link>
          <p className="eyebrow section-kicker">{project.category}</p>
          <h1>{project.title}</h1>
          <div className="detail-grid">
            <div className="detail-image">
              <Image
                src={`/images/${project.slug}.webp`}
                alt={project.alt}
                fill
                preload
                sizes="(max-width: 760px) 100vw, 63vw"
              />
            </div>
            <div className="detail-copy">
              <dl>
                <dt>Материал</dt>
                <dd>{project.material}</dd>
              </dl>
              <p>{project.description}</p>
              <p className="gallery-note">Концепт. Изображение сгенерировано.</p>
              <Link className="button button-dark" href="/#brief">
                Подготовить свой проект <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
          <Link className="text-link detail-next" href={`/portfolio/${next.slug}`}>
            Следующая работа <span aria-hidden="true">→</span>
            <strong>{next.title}</strong>
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
