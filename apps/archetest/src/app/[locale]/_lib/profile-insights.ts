import type { GuideAxis, GuideProfile } from './guide-profile'
import { GUIDE_TOPICS, type GuideTopic } from './guide-topics'

export const SOLITUDE_INSIGHT = {
  id: 'solitude',
  topic: 'conversation',
  codes: ['SZD', 'HYI'],
  refinement: 'INA',
} as const
export const PAUSE_INSIGHT = { id: 'pause', topic: 'pause', codes: ['AVD', 'ALX'] } as const
export const CHOICE_INSIGHT = { id: 'choice', topic: 'trust', codes: ['MAC', 'KAN'] } as const

// При равной уверенности сохраняем редакционный порядок.
const rules = [SOLITUDE_INSIGHT, PAUSE_INSIGHT, CHOICE_INSIGHT] as const

export interface ProfileInsight {
  id: typeof rules[number]['id']
  topic: GuideTopic
  basis: GuideAxis[]
  /** Иллюстрация с короткой шкалой, по которой исчерпан подтверждённый банк. */
  tentative: boolean
}

export function hasDetailedGuideBasis({ fact }: GuideAxis) {
  return (fact?.answered ?? 0) >= 15 && (fact?.confidence === 'moderate' || fact?.confidence === 'high')
}

export function guideExcludedCodes(hidden: readonly string[]) {
  return new Set(hidden.flatMap((topic) => GUIDE_TOPICS[topic] ?? []))
}

/** Применяется только к HYI и уточняющей INA. При несовпадении версий профиль не подтверждает исчерпание банка. */
function hasExhaustedShortBank({ fact }: GuideAxis) {
  return fact?.bankStatus === 'exhausted' && fact.total === 9 && fact.answered === 9 && fact.confidence === 'low'
}

function confidenceRank({ basis, tentative }: ProfileInsight) {
  if (tentative) { return 0 }
  return basis.every(({ fact }) => fact?.confidence === 'high') ? 2 : 1
}

export function buildProfileInsights(profile: GuideProfile, hidden: readonly string[] = []): ProfileInsight[] {
  const excluded = guideExcludedCodes(hidden)
  const available = new Map(
    profile.axes.filter((axis) =>
      axis.scope === 'general' && axis.hypothesis && axis.reason === null && !excluded.has(axis.code)
    ).map((axis) => [axis.code, axis]),
  )
  const insights: ProfileInsight[] = []
  for (const rule of rules) {
    if (hidden.includes(rule.topic)) { continue }
    const [first, second] = rule.codes
    const primary = available.get(first)
    const secondary = available.get(second)
    if (!primary || !secondary || !hasDetailedGuideBasis(primary)) { continue }

    const detailed = hasDetailedGuideBasis(secondary)
    const tentative = !detailed && rule.id === 'solitude' && hasExhaustedShortBank(secondary)
    if (!detailed && !tentative) { continue }

    const basis = [primary, secondary]
    if ('refinement' in rule) {
      const refinement = available.get(rule.refinement)
      if (refinement && (hasDetailedGuideBasis(refinement) || (tentative && hasExhaustedShortBank(refinement)))) {
        basis.push(refinement)
      }
    }
    insights.push({ id: rule.id, topic: rule.topic, basis, tentative })
  }
  return insights.sort((a, b) => confidenceRank(b) - confidenceRank(a))
}
