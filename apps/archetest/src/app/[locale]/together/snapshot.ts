import { ALL_SCALE_CODES } from '../_data/personality-types'
import { VIEW_CODES } from '../_lib/perspectives'
import { canInterpretProfileScale, getLeadingCharacterTraits, getProfileScale } from '../_lib/profile-sections'
import type { QuizScores } from '../_lib/scoring-core'
import type { Point, Trait } from './model'

export interface Snapshot {
  traits: Trait[]
  scores: Point[]
}

// Только общедоступные названия шкал с достаточным покрытием.
export function snapshot(scores: QuizScores | null): Snapshot {
  if (!scores) { return { traits: [], scores: [] } }
  const { normalized, relevantCounts, confidence } = scores
  const { leaders } = getLeadingCharacterTraits(normalized, relevantCounts, confidence)
  const traits = leaders.map((item) => item.code).filter((code): code is Trait => VIEW_CODES.some((c) => c === code))
  const points: Point[] = []
  for (const code of ALL_SCALE_CODES) {
    const scale = getProfileScale(code, normalized, relevantCounts, confidence)
    if (scale.score !== null && canInterpretProfileScale(scale)) { points.push({ code, score: scale.score }) }
  }
  return { traits, scores: points }
}
