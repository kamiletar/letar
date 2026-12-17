import { getGrowthPractices, GROWTH_PRACTICES_VERSION } from '../_data/growth-practices'
import { PERSONALITY_TYPES, type PersonalityTypeCode } from '../_data/personality-types'

export const PRACTICE_BOOKMARK_CHANGED = 'archetest:practice-bookmark-changed'

export const PRACTICE_OUTCOMES = ['helped', 'hard', 'later'] as const
export type PracticeOutcome = typeof PRACTICE_OUTCOMES[number]

function storageKey(userId: string): string {
  return `archetest-practice-bookmark:${userId}`
}

export function readPracticeBookmark(userId: string): string | null {
  try {
    return window.localStorage.getItem(storageKey(userId))
  } catch {
    return null
  }
}

export function resolvePracticeBookmark(raw: string | null) {
  if (!raw) { return null }
  try {
    const pointer: unknown = JSON.parse(raw)
    if (typeof pointer !== 'object' || pointer === null) { return null }
    const { version, code, index, outcome } = pointer as Record<string, unknown>
    const scale = PERSONALITY_TYPES.find((type) => type.code === code)
    if (
      version !== GROWTH_PRACTICES_VERSION || !scale
      || typeof index !== 'number' || !Number.isInteger(index) || index < 0
    ) { return null }
    const practice = getGrowthPractices(scale.code)[index]
    return practice
      ? { code: scale.code, index, practice, outcome: PRACTICE_OUTCOMES.find((value) => value === outcome) }
      : null
  } catch {
    return null
  }
}

export function savePracticeBookmark(userId: string, code: PersonalityTypeCode, index: number): boolean {
  const current = resolvePracticeBookmark(readPracticeBookmark(userId))
  if (current?.code === code && current.index === index) { return true }
  return writeBookmark(userId, code, index)
}

export function recordPracticeOutcome(
  userId: string,
  code: PersonalityTypeCode,
  index: number,
  outcome: PracticeOutcome,
): boolean {
  const current = resolvePracticeBookmark(readPracticeBookmark(userId))
  if (current?.code !== code || current.index !== index || !PRACTICE_OUTCOMES.includes(outcome)) { return false }
  return writeBookmark(userId, code, index, outcome)
}

function writeBookmark(userId: string, code: PersonalityTypeCode, index: number, outcome?: PracticeOutcome): boolean {
  if (!Number.isInteger(index) || index < 0 || !getGrowthPractices(code)[index]) { return false }
  try {
    window.localStorage.setItem(
      storageKey(userId),
      JSON.stringify({ version: GROWTH_PRACTICES_VERSION, code, index, outcome }),
    )
  } catch {
    return false
  }
  window.dispatchEvent(new Event(PRACTICE_BOOKMARK_CHANGED))
  return true
}

export function removePracticeBookmark(userId: string): boolean {
  try {
    window.localStorage.removeItem(storageKey(userId))
  } catch {
    return false
  }
  window.dispatchEvent(new Event(PRACTICE_BOOKMARK_CHANGED))
  return true
}
