import { expect, it } from 'vitest'
import { ALL_SCALE_CODES } from '../_data/personality-types'
import { computeScoresCore, confidenceFromCount } from '../_lib/scoring-core'
import { rulesFor } from './interaction-rules'
import { analyse } from './interactions'
import { type Kind, kind, type Point } from './model'
import { snapshot } from './snapshot'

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

it.each<{ context: Kind; axes: [Point['code'], Point['code']]; titles: [string, string] }>([
  { context: 'work', axes: ['OBC', 'MAC'], titles: ['Что входит в сдачу работы', 'What counts as delivery'] },
  { context: 'work', axes: ['INA', 'KAN'], titles: ['Напоминание по договорённости', 'A reminder you agreed on'] },
  {
    context: 'friends',
    axes: ['HIS', 'HUM'],
    titles: ['Есть ли сейчас силы выслушать', 'Is now a good time to listen?'],
  },
  { context: 'friends', axes: ['HON', 'MAC'], titles: ['Сколько стоит общий план', 'What the plan costs each friend'] },
  {
    context: 'family',
    axes: ['PAG', 'KAN'],
    titles: ['Можно ли возразить семейному плану', 'Room to object to a family plan'],
  },
  {
    context: 'family',
    axes: ['ALX', 'HUM'],
    titles: ['Поддержка, когда трудно подобрать слова', 'Support when words are hard to find'],
  },
  {
    context: 'family',
    axes: ['HON', 'MAC'],
    titles: ['Как разделить помощь родным', 'How to share care for a relative'],
  },
  {
    context: 'couple',
    axes: ['AVD', 'NAR'],
    titles: ['Когда просьба заслоняет вклад', 'When a request overshadows effort'],
  },
  {
    context: 'couple',
    axes: ['SZD', 'FAI'],
    titles: ['Пауза рядом с общим планом', 'Time alone within a shared plan'],
  },
  { context: 'home', axes: ['OBC', 'ANT'], titles: ['Проба перед общей покупкой', 'A trial before a shared purchase'] },
])('показывает $context $axes с конкретным шагом для обоих', ({ context, axes, titles }) => {
  const first = [{ code: axes[0], score: 40 }]
  const second = [{ code: axes[1], score: 86 }]
  for (const [index, lang] of ['ru', 'en'].entries()) {
    const [row] = analyse(first, second, context, lang)
    const [reverse] = analyse(second, first, context, lang)
    expect(row).toMatchObject({ title: titles[index], left: first[0], right: second[0] })
    expect(reverse).toMatchObject({ title: row.title, example: row.example, mine: row.theirs, theirs: row.mine })
    expect(row.mine).toMatch(lang === 'ru' ? /«[^»]+»/ : /“[^”]+”/)
    expect(row.theirs).toMatch(lang === 'ru' ? /«[^»]+»/ : /“[^”]+”/)
    expect(row.mine).not.toBe(row.theirs)
    expect(analyse([{ ...first[0], score: 39 }], second, context, lang).map(({ title }) => title)).not.toContain(
      row.title,
    )
    expect(analyse(first, [], context, lang)).toEqual([])
  }
})

it('по одним баллам предлагает разные способы поделить расходы друзей и помощь в семье', () => {
  const first: Point[] = [{ code: 'HON', score: 75 }]
  const second: Point[] = [{ code: 'MAC', score: 80 }]
  for (const lang of ['ru', 'en']) {
    const [friends] = analyse(first, second, 'friends', lang)
    const [family] = analyse(first, second, 'family', lang)
    for (const field of ['title', 'example', 'plus', 'risk', 'mine', 'theirs'] as const) {
      expect(friends[field]).not.toBe(family[field])
    }
  }
})

it('в обычном ранжировании показывает новые рабочие пересечения рядом с прежними', () => {
  const left: Point[] = [{ code: 'OBC', score: 90 }, { code: 'AVD', score: 80 }, { code: 'INA', score: 68 }]
  const right: Point[] = [{ code: 'MAC', score: 89 }, { code: 'DIR', score: 82 }, { code: 'KAN', score: 72 }]
  const readings = analyse(left, right, 'work', 'ru')
  expect(readings.slice(0, 2).map(({ left, right }) => [left.code, right.code])).toEqual([
    ['OBC', 'MAC'],
    ['AVD', 'DIR'],
  ])
  expect(readings.some(({ left, right }) => left.code === 'INA' && right.code === 'KAN')).toBe(true)
})

it('убирает новое пересечение при равно выраженных встречных направлениях', () => {
  const left: Point[] = [{ code: 'OBC', score: 70 }, { code: 'MAC', score: 85 }]
  const right: Point[] = [{ code: 'OBC', score: 70 }, { code: 'MAC', score: 92 }]
  const findCross = (profile: Point[]) => analyse(left, profile, 'work', 'ru').find((r) => r.left.code !== r.right.code)
  expect(findCross(right)).toBeUndefined()
  expect(findCross([{ ...right[0], score: 69 }, right[1]])).toMatchObject({ left: left[0], right: right[1] })
})

it('использует новую сцену лишь при достаточном покрытии шкалы в опубликованном профиле', () => {
  const mine: Point[] = [{ code: 'OBC', score: 80 }]
  function peer(answered: number) {
    const scores = computeScoresCore([])
    scores.normalized.MAC = 91
    scores.relevantCounts.MAC = answered
    scores.confidence.MAC = confidenceFromCount(answered)
    return snapshot(scores).scores
  }
  expect(analyse(mine, peer(4), 'work', 'ru')).toEqual([])
  expect(analyse(mine, peer(5), 'work', 'ru')[0]?.title).toBe('Что входит в сдачу работы')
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
