'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { categories, type Project } from '../projects'

const filters = ['Все работы', ...categories] as const

export function Gallery({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<(typeof filters)[number]>('Все работы')
  const visible = filter === 'Все работы' ? projects : projects.filter((project) => project.category === filter)

  return (
    <>
      <div className="gallery-controls">
        <div className="filters" role="group" aria-label="Фильтры портфолио">
          {filters.map((label) => (
            <button
              key={label}
              type="button"
              aria-pressed={label === filter}
              onClick={() => setFilter(label)}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="gallery-count" aria-live="polite">Проектов: {visible.length}</p>
      </div>
      <div className="gallery">
        {visible.map((project) => (
          <Link key={project.slug} className="project-card" href={`/portfolio/${project.slug}`}>
            <div className="project-image">
              <Image
                src={`/images/${project.slug}.webp`}
                alt=""
                fill
                sizes="(max-width: 600px) 100vw, (max-width: 960px) 50vw, 33vw"
              />
            </div>
            <div className="project-caption">
              <div>
                <h3>{project.title}</h3>
                <p>{project.category} · {project.material}</p>
              </div>
              <span className="project-arrow" aria-hidden="true">↗</span>
            </div>
          </Link>
        ))}
      </div>
      <p className="gallery-note">Концептуальное портфолио. Изображения проектов сгенерированы.</p>
    </>
  )
}
