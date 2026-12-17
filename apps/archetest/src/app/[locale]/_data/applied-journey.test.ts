import { describe, expect, it } from 'vitest'
import { CHARACTER_CODES } from '../_lib/profile-sections'
import { getEverydayGuide } from './everyday-guide'
import { getTraitPair } from './trait-pairs'

describe('Применение результата', () => {
  it.each(['ru', 'en'] as const)(
    '%s: у каждой из десяти черт есть пять контекстов, у каждой пары свой шаг',
    (locale) => {
      const steps = new Set<string>()
      for (const [index, code] of CHARACTER_CODES.entries()) {
        const guide = getEverydayGuide(code, locale)!
        expect(guide).toHaveLength(5)
        for (const text of guide) { expect(text.length).toBeGreaterThan(20) }
        for (const other of CHARACTER_CODES.slice(index + 1)) {
          const pair = getTraitPair(code, other, locale)!
          expect(pair).toEqual(getTraitPair(other, code, locale))
          expect(pair).toHaveLength(3)
          for (const text of pair) { expect(text.length).toBeGreaterThan(15) }
          steps.add(pair[2])
        }
      }
      expect(steps.size).toBe(45)
      expect(getTraitPair('INA', 'PAR', locale)).toBeUndefined()
      expect(getEverydayGuide('HYI', locale)).toBeUndefined()
    },
  )
})
