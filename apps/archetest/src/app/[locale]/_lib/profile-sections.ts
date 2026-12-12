import {
  ALL_SCALE_CODES,
  HEXAGRAM_SCALE_CODES,
  PERSONALITY_TYPES,
  type PersonalityTypeCode,
  STATE_CODES,
} from '../_data/personality-types'
import { computeIpsativeRanking } from './ipsative'
import { confidenceFromCount, type ScaleConfidence } from './scoring-core'

type ScaleValues<T> = Partial<Record<PersonalityTypeCode, T>>

export const CHARACTER_CODES = PERSONALITY_TYPES.filter(({ cluster }) =>
  cluster === 'A' || cluster === 'B' || cluster === 'C'
).map(({ code }) => code)

export const ATTENTION_CODES = ['INA', 'HYI'] as const
export const AUDHD_SOURCE_URL =
  'https://lens.monash.edu/what-is-audhd-5-important-things-to-know-when-someone-has-both-autism-and-adhd/'
export const FOCUS_CODES = ['SZD', ...ATTENTION_CODES, 'ASD'] as const

export function isFocusScale(code: PersonalityTypeCode): code is typeof FOCUS_CODES[number] {
  return FOCUS_CODES.some((focusCode) => focusCode === code)
}

const neurodivergenceCodes: readonly PersonalityTypeCode[] = [...ATTENTION_CODES, 'ASD']

export const PROFILE_SECTIONS = [
  { title: 'character', codes: CHARACTER_CODES },
  { title: 'neurodivergence', codes: neurodivergenceCodes },
  { title: 'triads', codes: HEXAGRAM_SCALE_CODES },
  { title: 'states', codes: STATE_CODES },
  {
    title: 'other',
    codes: ALL_SCALE_CODES.filter((code) =>
      !CHARACTER_CODES.includes(code) && !neurodivergenceCodes.includes(code)
      && !HEXAGRAM_SCALE_CODES.includes(code) && !STATE_CODES.includes(code)
    ),
  },
] as const

export function getProfileScale(
  code: PersonalityTypeCode,
  scores: ScaleValues<number>,
  counts?: ScaleValues<number> | null,
  confidence?: ScaleValues<ScaleConfidence> | null,
) {
  const count = counts?.[code]
  const answered = count !== undefined && Number.isFinite(count) && count >= 0 ? count : null
  const value = scores[code]
  const measured = counts ? answered !== null && answered > 0 : (value ?? 0) > 0
  const score = measured && value !== undefined && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null
  return {
    score,
    answered,
    confidence: score === null
      ? null
      : confidence?.[code] ?? (answered === null ? null : confidenceFromCount(answered)),
  }
}

export function getLeadingCharacterTraits(scores: ScaleValues<number>, counts?: ScaleValues<number> | null) {
  const available = CHARACTER_CODES.filter((code) => getProfileScale(code, scores, counts).score !== null)
  if (counts) {
    return computeIpsativeRanking(scores, counts, {
      exclude: ALL_SCALE_CODES.filter((code) => !available.includes(code)),
    }).slice(0, 3).map((entry) => ({ code: entry.code, score: entry.normalized, interval: entry }))
  }

  return available.map((code) => ({ code, score: scores[code]!, interval: null }))
    .sort((a, b) => b.score - a.score || a.code.localeCompare(b.code)).slice(0, 3)
}

export function getQualifiedLeadingCharacterTraits(
  scores: ScaleValues<number>,
  counts?: ScaleValues<number> | null,
  confidence?: ScaleValues<ScaleConfidence> | null,
) {
  if (!counts) { return [] }

  const qualified: ScaleValues<number> = {}
  for (const code of CHARACTER_CODES) {
    const scale = getProfileScale(code, scores, counts, confidence)
    if (
      scale.score === null || scale.answered === null || scale.confidence === 'insufficient'
      || confidenceFromCount(scale.answered) === 'insufficient'
    ) { continue }
    qualified[code] = scale.score
  }
  return getLeadingCharacterTraits(qualified, counts)
}

export function getTriadCodesByScore(scores: ScaleValues<number>, counts?: ScaleValues<number> | null) {
  return HEXAGRAM_SCALE_CODES.map((code) => ({ code, score: getProfileScale(code, scores, counts).score }))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    .map(({ code }) => code)
}
