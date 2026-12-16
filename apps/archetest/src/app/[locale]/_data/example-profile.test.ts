import { expect, it } from 'vitest'
import { EXAMPLE_PROFILE } from './example-profile'

it('отличает нулевой балл от отсутствия данных и сохраняет порядок шкал', () => {
  expect(EXAMPLE_PROFILE).toEqual([
    { code: 'PAR', score: 47.1, answers: 14 },
    { code: 'INA', score: 0, answers: 2 },
    { code: 'HYI', score: null, answers: 0 },
  ])
})
