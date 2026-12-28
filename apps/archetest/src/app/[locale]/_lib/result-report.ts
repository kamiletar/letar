import { getGrowthPractices } from '../_data/growth-practices'
import {
  EVERYDAY_SCALES,
  formatArchetypeName,
  PERSONALITY_TYPES,
  replaceTypeCodes,
  type ScaleCode,
} from '../_data/personality-types'
import { canPreviewScale, getProfileScale, isFocusScale } from './profile-sections'
import type { ScaleConfidence } from './scoring-core'

export interface ResultReportInput {
  scores: Partial<Record<ScaleCode, number>>
  relevantCounts?: Partial<Record<ScaleCode, number>> | null
  confidence?: Partial<Record<ScaleCode, ScaleConfidence>> | null
  locale: string
  showClinical?: boolean
}

/** Единый снимок таблицы и расшифровок; пропуск не превращается в нулевой балл. */
export function buildResultReport(
  { scores, relevantCounts, confidence, locale, showClinical = false }: ResultReportInput,
) {
  const isRu = locale === 'ru'
  const core = PERSONALITY_TYPES.map((type) => {
    const scale = getProfileScale(type.code, scores, relevantCounts, confidence)
    const canInterpret = canPreviewScale(scale)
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
      practices: !canInterpret || scale.score === 0
        ? []
        : getGrowthPractices(type.code).map((practice) =>
          replaceTypeCodes(isRu ? practice.text : practice.textEn, isRu, showClinical)
        ),
    }
  })
  const everyday = EVERYDAY_SCALES.map((type) => {
    const scale = getProfileScale(type.code, scores, relevantCounts, confidence)
    const canInterpret = canPreviewScale(scale)
    return {
      ...scale,
      code: type.code,
      label: isRu ? type.label : type.labelEn,
      clinical: showClinical ? (isRu ? type.clinical : type.clinicalEn) : null,
      description: isRu ? type.description : type.descriptionEn,
      beta: false,
      canInterpret,
      whenHigh: canInterpret && scale.score !== null && scale.score >= 40
        ? (isRu ? type.whenHigh : type.whenHighEn)
        : null,
      practices: canInterpret && scale.score !== 0 ? [isRu ? type.step : type.stepEn] : [],
    }
  })
  return [...core, ...everyday]
}

export type ResultReportRow = ReturnType<typeof buildResultReport>[number]
export interface ReportMethodology {
  bankVersion: number
  scoringVersion: number
  calculatedAt?: string
}
