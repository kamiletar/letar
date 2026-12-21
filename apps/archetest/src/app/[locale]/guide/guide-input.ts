import { ALL_SCALE_CODES, type PersonalityTypeCode } from '../_data/personality-types'
import type { GuideProfileInput } from '../_lib/guide-profile'
import { BANK_SCORING_DATA_V1, BANK_V3_SCORING_DATA_V2, BANK_V4_SCORING_DATA_V2 } from '../_lib/scoring-core'

function publicValues<T>(values: Readonly<Partial<Record<PersonalityTypeCode, T>>>) {
  return Object.fromEntries(
    ALL_SCALE_CODES.filter((code) => values[code] !== undefined).map((code) => [code, values[code]]),
  )
}

/** Одинаковый белый список на границе серверных данных и для локального результата гостя. */
export function makeGuideInput(
  { source, date, bankVersion, scoringVersion, scores, relevantCounts, confidence }: Omit<
    GuideProfileInput,
    'visibleCodes' | 'bank' | 'authorWords'
  >,
): GuideProfileInput {
  const bank = bankVersion === 3 && scoringVersion === 1
    ? BANK_SCORING_DATA_V1
    : bankVersion === 3 && scoringVersion === 2
    ? BANK_V3_SCORING_DATA_V2
    : bankVersion === 4 && scoringVersion === 2
    ? BANK_V4_SCORING_DATA_V2
    : null
  return {
    source,
    date,
    bankVersion,
    scoringVersion,
    visibleCodes: ALL_SCALE_CODES,
    scores: publicValues(scores),
    relevantCounts: relevantCounts ? publicValues(relevantCounts) : null,
    confidence: confidence ? publicValues(confidence) : null,
    ...(bank ? { bank: { version: bankVersion, totalRelevantByScale: publicValues(bank.totalRelevantByScale) } } : {}),
  }
}
