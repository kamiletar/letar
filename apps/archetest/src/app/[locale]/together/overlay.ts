import { ALL_SCALE_CODES, type PersonalityTypeCode as Code } from '../_data/personality-types'
import { computeHexagramGeometry } from '../_lib/hexagram-geometry'
import { CHARACTER_CODES } from '../_lib/profile-sections'
import { groupRadarAxes } from '../_lib/radar-sectors'
import type { Point } from './model'

export type Mode = 'character' | 'all' | 'both' | 'light' | 'dark'
// Берём из личной гексаграммы только направления. Ноль находится в центре.
const template = computeHexagramGeometry({ HUM: 100, MAC: 100, FAI: 100, ANT: 100, KAN: 100, NAR: 100 }, 360)
export const light = template.light.map((v) => v.code)
export const dark = template.dark.map((v) => v.code)
const hex: Code[] = ['HUM', 'MAC', 'FAI', 'ANT', 'KAN', 'NAR']
export function axes(mode: Mode) {
  if (mode === 'both') { return hex }
  if (mode === 'light') { return light }
  if (mode === 'dark') { return dark }
  return groupRadarAxes(mode === 'character' ? CHARACTER_CODES : ALL_SCALE_CODES, (c) => c).flatMap((g) => g.points)
}
export function coordinates(code: Code, codes: Code[], triads: boolean, value: number) {
  if (triads) {
    const { point } = [...template.light, ...template.dark].find((v) => v.code === code)!
    return { x: 180 + (point.x - 180) * value / 100, y: 180 + (point.y - 180) * value / 100 }
  }
  const angle = codes.indexOf(code) * 2 * Math.PI / codes.length
  return { x: 180 + 1.35 * value * Math.sin(angle), y: 180 - 1.35 * value * Math.cos(angle) }
}
export function segments(codes: Code[], points: Point[]) {
  const present = new Set(points.map((row) => row.code))
  return codes.flatMap((code, i) => {
    const next = codes[(i + 1) % codes.length]
    return present.has(code) && present.has(next) ? [[code, next]] : []
  })
}
