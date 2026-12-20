import { expect, it } from 'vitest'
import { ALL_SCALE_CODES } from '../_data/personality-types'
import { rulesFor } from './interaction-rules'
import { analyse } from './interactions'
import { kind, type Point } from './model'

const a: Point[] = [{ code: 'AVD', score: 81 }, { code: 'ALX', score: 66 }, { code: 'HUM', score: 64 }]
const b: Point[] = [{ code: 'DIR', score: 76 }, { code: 'FAI', score: 85 }, { code: 'AVD', score: 0 }]
it('сохраняет смысл при смене зрителя и учитывает вторую черту', () => {
  for (const context of kind.options) {
    const original = analyse(a, b, context, 'ru')
    const swapped = analyse(b, a, context, 'ru')
    expect(original.length).toBeGreaterThan(0)
    expect(swapped.map((x) => x.title)).toEqual(original.map((x) => x.title))
    for (const [i, r] of original.entries()) {
      expect(r.mine).toEqual(swapped[i].theirs)
      expect(r.theirs).toEqual(swapped[i].mine)
    }
  }
  const selected = analyse(a, b, 'couple', 'ru').find((r) => r.left.code === 'AVD' && r.right.code === 'DIR')!
  expect(selected.mine).toContain('слов')
  expect(selected.mine).not.toBe(analyse([a[0]], b, 'couple', 'ru').find((r) => r.right.code === 'DIR')?.mine)
})
it('придаёт разный смысл одним данным во всех пяти контекстах', () => {
  const examples = kind.options.map((k) => analyse(a, b, k, 'en')[0].example)
  expect(new Set(examples).size).toBe(5)
})
it('различает общий риск и контраст, не выдумывает отсутствующие баллы и состояния', () => {
  expect(analyse(a, [], 'work', 'ru')).toEqual([])
  expect(analyse([{ code: 'DPR', score: 99 }], b, 'work', 'ru')).toEqual([])
  expect(analyse([a[0]], [b[2]], 'home', 'ru')[0].right.score).toBe(0)
  const both = analyse(a, a, 'couple', 'ru')
  expect(both[0].left.code).toBe('AVD')
  expect(both[0].right.code).toBe('AVD')
  expect(both[0].mine).toBe(both[0].theirs)
  expect(analyse([{ code: 'AAV', score: 88 }], b, 'work', 'ru')).toEqual([])
})
it('объясняет пересечение светлой и тёмной триад и меняет перспективу', () => {
  const [r] = analyse([{ code: 'FAI', score: 75 }], [{ code: 'MAC', score: 84 }], 'work', 'ru')
  expect(r.risk).toContain('услови')
  expect(r.mine).not.toBe(r.theirs)
})

it('сверяет советы при перестановке профилей по всему ядру и во всех сценариях', () => {
  const first = ALL_SCALE_CODES.map((code, i) => ({ code, score: 40 + i * 2 }))
  const second = ALL_SCALE_CODES.map((code, i) => ({ code, score: 97 - i * 2 }))
  for (const context of kind.options) {
    for (const lang of ['ru', 'en']) {
      const readings = analyse(first, second, context, lang)
      const reversed = analyse(second, first, context, lang)
      expect(readings.map((r) => [r.title, r.left, r.right, r.mine, r.theirs, r.example])).toEqual(
        reversed.map((r) => [r.title, r.right, r.left, r.theirs, r.mine, r.example]),
      )
      const pairs = readings.map((r) => [r.left.code, r.right.code].sort().join('-'))
      expect(new Set(pairs).size).toBe(pairs.length)
      for (const rule of rulesFor(context)) {
        const [a, b] = rule.axes
        const [row] = analyse([{ code: a, score: 80 }], [{ code: b, score: 80 }], context, lang)
        expect(row.title).toBe(rule.title[lang === 'ru' ? 0 : 1])
      }
    }
  }
})
