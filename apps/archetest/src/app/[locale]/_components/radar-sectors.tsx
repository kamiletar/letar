'use client'

import { useTranslations } from 'next-intl'
import type { groupRadarAxes } from '../_lib/radar-sectors'
import './radar-sectors.css'

export function RadarSectorLegend({ sectors }: { sectors: ReturnType<typeof groupRadarAxes<string>> }) {
  const t = useTranslations('profileSections')
  if (sectors.length < 2) {
    return null
  }
  return (
    <ul className="radar-sector-legend">
      {sectors.map(({ title, points }) => (
        <li key={title} data-radar-sector={title} title={points.join(', ')}>
          <span aria-hidden="true" />
          {t(title)}
        </li>
      ))}
    </ul>
  )
}
