import { ALL_SCALE_CODES, type PersonalityTypeCode } from '../_data/personality-types'
import { canPreviewScale, CHARACTER_CODES, getProfileScale, isPreliminaryScale } from './profile-sections'
import { getScaleLevel } from './scoring-core'

type ScaleArgs = Parameters<typeof getProfileScale>
export type PersonalBook = ReturnType<typeof buildPersonalBook>

// Такой же порог, как у сочетания ролей на радаре. Новых баллов и сумм шкал нет.
export function buildPersonalBook(scores: ScaleArgs[1], counts: ScaleArgs[2], confidence?: ScaleArgs[3]) {
  const rows = ALL_SCALE_CODES.map((code) => ({ code, ...getProfileScale(code, scores, counts, confidence) }))
    .filter((row) =>
      canPreviewScale(row) && row.score !== null
      && ['significant', 'high', 'extreme'].includes(getScaleLevel(row.score))
    )
    .sort((a, b) => b.score! - a.score!)
  const strong = rows.filter((row) => !isPreliminaryScale(row)).map((row) => row.code)
  const tentative = rows.filter(isPreliminaryScale).map((row) => row.code)
  const roles = strong.filter((code) => CHARACTER_CODES.includes(code))
  return { strong, tentative, roles, rows }
}

export type Role = PersonalityTypeCode
export type Lang = 'ru' | 'en'
