import { ALL_SCALE_CODES, type PersonalityTypeCode } from '../_data/personality-types'

export function getArchetypePath(code: PersonalityTypeCode) {
  return `/archetypes/${code.toLowerCase()}` as const
}

export function getArchetypeCode(slug: string) {
  return ALL_SCALE_CODES.find((code) => code.toLowerCase() === slug)
}
