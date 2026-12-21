import type { PersonalityTypeCode } from '../_data/personality-types'

const topics = {
  quiet: ['SZD'],
  conversation: ['ASD', 'INA', 'HYI'],
  focus: ['HIS', 'SZT'],
  pause: ['AVD', 'ALX', 'BOR'],
  decision: ['PAR', 'OBC', 'PAG', 'DIR'],
  trust: ['HUM', 'KAN', 'FAI', 'MAC'],
  contribution: ['NAR', 'ANT', 'HON'],
  boundaries: ['SAD', 'MAS', 'DEP'],
  relationship: ['AAX', 'AAV'],
  period: ['BAR', 'DPR'],
} as const satisfies Record<string, readonly PersonalityTypeCode[]>

export type GuideTopic = keyof typeof topics
/** Основные оси темы. Уединение также может уточнять переход к разговору. */
export const GUIDE_TOPICS: Record<string, readonly PersonalityTypeCode[]> = topics
