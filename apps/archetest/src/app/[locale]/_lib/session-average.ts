import { ALL_SCALE_CODES, type PersonalityTypeCode } from '../_data/personality-types'
import { BANK_SCORING_DATA, computeActualMax, type ScoringData } from './scoring-core'

interface AveragePortion {
  questionBankVersion: number
  isValid: boolean
  scores: string | null
  answers: readonly { question: { sortOrder: number } | null }[]
}

export function comparableBankVersions(activeVersion: number): number[] {
  return activeVersion === 5 ? [3, 4, 5] : activeVersion === 4 ? [3, 4] : [activeVersion]
}

export function averageQuizPortions(
  portions: readonly AveragePortion[],
  activeVersion: number,
  data: ScoringData = BANK_SCORING_DATA,
): Record<PersonalityTypeCode, number> | null {
  const versions = new Set(comparableBankVersions(activeVersion))
  const totals = Object.fromEntries(ALL_SCALE_CODES.map((code) => [code, 0])) as Record<PersonalityTypeCode, number>
  let count = 0
  for (const portion of portions) {
    if (!portion.isValid || !versions.has(portion.questionBankVersion) || !portion.scores) { continue }
    const sortOrders = [...new Set(portion.answers.flatMap(({ question }) => question ? [question.sortOrder] : []))]
    if (!sortOrders.length) { continue }
    const raw = JSON.parse(portion.scores) as Record<string, number>
    for (const code of ALL_SCALE_CODES) {
      const max = computeActualMax(code, sortOrders, data)
      totals[code] += max > 0 ? Math.round((raw[code] ?? 0) / max * 1000) / 10 : 0
    }
    count++
  }
  if (count < 2) { return null }
  for (const code of ALL_SCALE_CODES) {
    totals[code] = Math.round((totals[code] / count) * 10) / 10
  }
  return totals
}
