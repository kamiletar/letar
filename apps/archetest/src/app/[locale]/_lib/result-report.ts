import { getGrowthPractices } from '../_data/growth-practices'
import {
  formatArchetypeName,
  PERSONALITY_TYPES,
  type PersonalityTypeCode,
  replaceTypeCodes,
} from '../_data/personality-types'
import { canInterpretProfileScale, CHARACTER_CODES, getProfileScale, isFocusScale } from './profile-sections'
import type { ScaleConfidence } from './scoring-core'

export interface ResultReportInput {
  scores: Partial<Record<PersonalityTypeCode, number>>
  relevantCounts?: Partial<Record<PersonalityTypeCode, number>> | null
  confidence?: Partial<Record<PersonalityTypeCode, ScaleConfidence>> | null
  locale: string
  showClinical?: boolean
}

/** Единый снимок таблицы и расшифровок; пропуск не превращается в нулевой балл. */
export function buildResultReport(
  { scores, relevantCounts, confidence, locale, showClinical = false }: ResultReportInput,
) {
  const isRu = locale === 'ru'
  return PERSONALITY_TYPES.map((type) => {
    const scale = getProfileScale(type.code, scores, relevantCounts, confidence)
    const canInterpret = canInterpretProfileScale(scale)
    return {
      code: type.code,
      label: formatArchetypeName(type, isRu),
      clinical: showClinical ? (isRu ? type.clinical : type.clinicalEn) : null,
      description: isRu ? type.description : type.descriptionEn,
      whenHigh: canInterpret && !isFocusScale(type.code) && scale.score !== null && scale.score >= 40
        ? (isRu ? type.whenHigh : type.whenHighEn)
        : null,
      beta: type.beta ?? false,
      ...scale,
      canInterpret,
      practices: !canInterpret || (scale.score === 0 && CHARACTER_CODES.includes(type.code))
        ? []
        : getGrowthPractices(type.code).map((practice) =>
          replaceTypeCodes(isRu ? practice.text : practice.textEn, isRu, showClinical)
        ),
    }
  })
}

export type ResultReportRow = ReturnType<typeof buildResultReport>[number]
export interface ReportMethodology {
  bankVersion: number
  scoringVersion: number
  calculatedAt?: string
}
