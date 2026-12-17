import { expect, it } from 'vitest'
import { axes, segments } from './overlay'
it('сохраняет общие координаты, пропуски и измеренный ноль', () => {
  expect(axes('character')).toHaveLength(10)
  expect(new Set(axes('all')).size).toBe(27)
  expect(axes('both')).toEqual(['HUM', 'MAC', 'FAI', 'ANT', 'KAN', 'NAR'])
  const line = segments(['HUM', 'KAN', 'FAI'], [{ code: 'HUM', score: 0 }, { code: 'FAI', score: 95 }])
  expect(line).toEqual([['FAI', 'HUM']])
})
