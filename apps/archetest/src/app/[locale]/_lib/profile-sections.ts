import {
  ALL_SCALE_CODES,
  EVERYDAY_SCALE_CODES,
  HEXAGRAM_SCALE_CODES,
  isEverydayScale,
  PERSONALITY_TYPES,
  type PersonalityTypeCode,
  type ScaleCode,
  STATE_CODES,
} from '../_data/personality-types'
import { computeIpsativeRanking } from './ipsative'
import { CONFIDENCE_THRESHOLDS, confidenceFromCount, type ScaleConfidence } from './scoring-core'

type ScaleValues<T> = Partial<Record<ScaleCode, T>>

export function formatProfilePercent(value: number, locale: string): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)}%`
}

export const CHARACTER_CODES = PERSONALITY_TYPES.filter(({ cluster }) =>
  cluster === 'A' || cluster === 'B' || cluster === 'C'
).map(({ code }) => code)

export const ATTENTION_CODES = ['INA', 'HYI'] as const
export const AUDHD_SOURCE_URL =
  'https://lens.monash.edu/what-is-audhd-5-important-things-to-know-when-someone-has-both-autism-and-adhd/'
export const FOCUS_CODES = ['SZD', ...ATTENTION_CODES, 'ASD'] as const

export function isFocusScale(code: ScaleCode): code is typeof FOCUS_CODES[number] {
  return FOCUS_CODES.some((focusCode) => focusCode === code)
}

export function getProfileDefinitionKey(code: ScaleCode) {
  if (isEverydayScale(code)) { return `otherDescriptions.${code}` as const }
  if (isFocusScale(code)) { return `scales.${code}.description` as const }
  if (HEXAGRAM_SCALE_CODES.includes(code)) { return `triadDescriptions.${code}` as const }
  return CHARACTER_CODES.includes(code)
    ? `characterDescriptions.${code}` as const
    : `otherDescriptions.${code}` as const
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

export const RESULT_SECTIONS = [...PROFILE_SECTIONS, { title: 'everyday', codes: EVERYDAY_SCALE_CODES }] as const
export type ProfileSection = typeof RESULT_SECTIONS[number]['title']

export function getProfileScale(
  code: ScaleCode,
  scores: ScaleValues<number>,
  counts?: ScaleValues<number> | null,
  confidence?: ScaleValues<ScaleConfidence> | null,
) {
  const count = counts?.[code]
  const answered = count !== undefined && Number.isSafeInteger(count) && count >= 0 ? count : null
  const value = scores[code]
  const measured = counts || isEverydayScale(code) ? answered !== null && answered > 0 : (value ?? 0) > 0
  const score = measured && value !== undefined && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null
  return {
    score,
    answered,
    confidence: score === null
      ? null
      : confidence?.[code] ?? (answered === null ? null : confidenceFromCount(answered)),
  }
}

export function canInterpretProfileScale({ score, answered, confidence }: ReturnType<typeof getProfileScale>): boolean {
  return score !== null && answered !== null && confidence !== 'insufficient'
    && confidenceFromCount(answered) !== 'insufficient'
}

/** В личном разборе мало ответов означает предварительный текст. Отсутствие счётчика и противоречия не домысливаем. */
export function canPreviewScale({ score, answered, confidence }: ReturnType<typeof getProfileScale>) {
  return score !== null && answered !== null && Number.isSafeInteger(answered) && answered > 0
    && (confidence !== 'insufficient' || confidenceFromCount(answered) === 'insufficient')
}

export function isPreliminaryScale(
  { answered, confidence }: Pick<ReturnType<typeof getProfileScale>, 'answered' | 'confidence'>,
) {
  return answered !== null
    && (answered < CONFIDENCE_THRESHOLDS.moderate || confidence === 'low' || confidence === 'insufficient')
}

/** Порядок для личного чтения. Не меняет рейтинг для скоринга, общей ссылки и сравнений. */
export function getPersonalCharacterTraits(
  scores: ScaleValues<number>,
  counts?: ScaleValues<number> | null,
  confidence?: ScaleValues<ScaleConfidence> | null,
) {
  const ranked = getLeadingCharacterTraits(scores, counts, confidence)
  if (!counts || ranked.leaders.length) { return ranked }
  return rankCharacterTraits(scores, counts, confidence, canPreviewScale)
}

export function getLeadingCharacterTraits(
  scores: ScaleValues<number>,
  counts?: ScaleValues<number> | null,
  confidence?: ScaleValues<ScaleConfidence> | null,
) {
  return rankCharacterTraits(scores, counts, confidence, canInterpretProfileScale)
}

function rankCharacterTraits(
  scores: ScaleValues<number>,
  counts: ScaleValues<number> | null | undefined,
  confidence: ScaleValues<ScaleConfidence> | null | undefined,
  eligible: typeof canInterpretProfileScale,
) {
  const exclude = ALL_SCALE_CODES.filter((code) =>
    !CHARACTER_CODES.includes(code) || !eligible(getProfileScale(code, scores, counts, confidence))
  )
  const ranked = counts ? computeIpsativeRanking(scores, counts, { exclude }) : []
  // Измеренный ноль остаётся в таблице, но не даёт оснований выделять черту.
  const leaders = ranked.filter((entry) => entry.normalized > 0).slice(0, 3).map((entry) => ({
    code: entry.code,
    score: entry.normalized,
    interval: entry,
  }))
  return { leaders, onlyZeros: ranked.length > 0 && leaders.length === 0 }
}

export function getScaleCodesByScore(
  codes: readonly PersonalityTypeCode[],
  scores: ScaleValues<number>,
  counts?: ScaleValues<number> | null,
) {
  return codes.map((code) => ({ code, score: getProfileScale(code, scores, counts).score }))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    .map(({ code }) => code)
}

export function getTriadCodesByScore(scores: ScaleValues<number>, counts?: ScaleValues<number> | null) {
  return getScaleCodesByScore(HEXAGRAM_SCALE_CODES, scores, counts)
}
