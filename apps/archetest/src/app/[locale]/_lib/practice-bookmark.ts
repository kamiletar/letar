import { getGrowthPractices, GROWTH_PRACTICES_VERSION } from '../_data/growth-practices'
import { PERSONALITY_TYPES, type PersonalityTypeCode } from '../_data/personality-types'

export const PRACTICE_BOOKMARK_CHANGED = 'archetest:practice-bookmark-changed'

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
    const { version, code, index } = pointer as Record<string, unknown>
    const scale = PERSONALITY_TYPES.find((type) => type.code === code)
    if (
      version !== GROWTH_PRACTICES_VERSION || !scale
      || typeof index !== 'number' || !Number.isInteger(index) || index < 0
    ) { return null }
    const practice = getGrowthPractices(scale.code)[index]
    return practice ? { code: scale.code, index, practice } : null
  } catch {
    return null
  }
}

export function savePracticeBookmark(userId: string, code: PersonalityTypeCode, index: number): boolean {
  if (!Number.isInteger(index) || index < 0 || !getGrowthPractices(code)[index]) { return false }
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify({ version: GROWTH_PRACTICES_VERSION, code, index }))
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
