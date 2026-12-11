import { PROFILE_SECTIONS } from './profile-sections'

type Sector = typeof PROFILE_SECTIONS[number]['title']

const sectorByCode = new Map<string, { title: Sector; order: number }>()
for (const { title, codes } of PROFILE_SECTIONS) {
  for (const code of codes) {
    // Ось общая для характера и тёмной триады. На радаре она занимает одно место.
    if (!sectorByCode.has(code)) {
      sectorByCode.set(code, { title, order: sectorByCode.size })
    }
  }
}

export function groupRadarAxes<T>(axes: readonly T[], getCode: (axis: T) => string) {
  const groups = new Map<Sector, T[]>()
  for (const axis of axes) {
    const sector = sectorByCode.get(getCode(axis))?.title ?? 'other'
    const group = groups.get(sector)
    if (group) {
      group.push(axis)
    } else {
      groups.set(sector, [axis])
    }
  }
  const order = (axis: T) => sectorByCode.get(getCode(axis))?.order ?? sectorByCode.size
  return PROFILE_SECTIONS.flatMap(({ title }) => {
    const points = groups.get(title)
    return points ? [{ title, points: points.sort((a, b) => order(a) - order(b)) }] : []
  })
}

/** Дуга сектора начинается на полшага раньше первой оси и оставляет зазор между группами. */
export function radarSectorArc(
  cx: number,
  cy: number,
  radius: number,
  firstAngle: number,
  size: number,
  total: number,
) {
  const step = 2 * Math.PI / total
  const gap = Math.min(step * 0.25, 0.045)
  const start = firstAngle - step / 2 + gap
  const end = start + step * size - 2 * gap
  const point = (angle: number) => `${cx + Math.cos(angle) * radius} ${cy + Math.sin(angle) * radius}`
  return `M ${point(start)} A ${radius} ${radius} 0 ${end - start > Math.PI ? 1 : 0} 1 ${point(end)}`
}
