import { expect, it } from 'vitest'
import { everydayPlan } from './everyday'
import { COUNT } from './model'

it('у каждой из 11 тем есть 6 разных симметричных договорённостей', () => {
  for (const lang of ['ru', 'en']) {
    for (let i = 0; i < COUNT; i++) {
      const plans = new Set<string>()
      for (const a of [0, 1, 2]) {
        for (const b of [0, 1, 2]) {
          const plan = everydayPlan(i, a, b, lang)!
          expect(plan).toBe(everydayPlan(i, b, a, lang))
          expect(plan.length).toBeGreaterThan(25)
          expect(plan.length).toBeLessThan(400)
          plans.add(plan)
        }
      }
      expect(plans.size).toBe(6)
      expect(everydayPlan(i, null, 0, lang)).toBeUndefined()
    }
  }
})
