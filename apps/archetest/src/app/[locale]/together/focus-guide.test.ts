import { expect, it } from 'vitest'
import { focusGuide, focusMatch } from './focus-guide'
import { analyse } from './interactions'
import { kind } from './model'

it('отличает привычную тишину от перемены после работы и оставляет возможность поделиться сразу', () => {
  const pair = focusGuide('couple', 'ru', true)
  expect(pair.mine).toMatch(/макет/i)
  expect(pair.theirs).toContain('репетиции')
  const text = pair.details.map((detail) => detail.text).join(' ')
  expect(text).toContain('Показывай сейчас')
  expect(text).toContain('порадоваться')
  expect(text).toContain('вместе')
  expect(text).toContain('после работы')
  expect(text).toContain('не доказывают')
  expect(text).toContain('сигнал')
  expect(text).toContain('не пишите')
})

it('у коллег различает идею на потом и срочную остановку печати', () => {
  const work = focusGuide('work', 'en', true)
  expect(work.mine).toContain('poster')
  expect(work.theirs).toContain('budget')
  const text = work.details.map((detail) => detail.text).join(' ')
  expect(text).toContain('printing')
  expect(text).toContain('notification')
  expect(text).toContain('both busy')
  expect(text).toContain('together')
})

it('предлагает разные вопросы по радару и триадам без новых баллов и без роли по профилю', () => {
  const [space] = analyse([{ code: 'SZD', score: 77 }], [{ code: 'HIS', score: 70 }], 'work', 'ru')
  const [credit] = analyse([{ code: 'HUM', score: 64 }], [{ code: 'NAR', score: 55 }], 'work', 'ru')
  const [trust] = analyse([{ code: 'FAI', score: 62 }], [{ code: 'MAC', score: 64 }], 'work', 'ru')
  expect(focusMatch(space)).toBe(true)
  expect(focusMatch(credit)).toBe(true)
  expect(focusMatch(trust)).toBe(false)
  const example = focusGuide('work', 'ru', true)
  expect(focusGuide('work', 'ru', true, trust)).toEqual(example)
  const quiet = focusGuide('work', 'ru', true, space)
  const praise = focusGuide('work', 'ru', true, credit)
  expect(quiet.details).not.toEqual(praise.details)
  for (const guide of [quiet, praise]) {
    expect(guide.mine).toBe(example.mine)
    expect(guide.details).toHaveLength(example.details.length + 1)
    expect(JSON.stringify(guide)).not.toContain('%')
  }
})

it('при смене зрителя к теме возвращается тот, кто был занят', () => {
  for (const lang of ['ru', 'en']) {
    for (const context of kind.options) {
      const a = [{ code: 'INA' as const, score: 66 }]
      const b = [{ code: 'OBC' as const, score: 76 }]
      const first = focusGuide(context, lang, true, analyse(a, b, context, lang).find(focusMatch))
      const second = focusGuide(context, lang, false, analyse(b, a, context, lang).find(focusMatch))
      expect(first.mine).not.toBe(first.theirs)
      expect(first.mine).toMatch(lang === 'ru' ? /^«.+»\.?$/u : /^“.+”$/u)
      expect(first.theirs).toMatch(lang === 'ru' ? /^«.+»\.?$/u : /^“.+”$/u)
      expect(second).toEqual({ ...first, mine: first.theirs, theirs: first.mine })
      if (lang === 'en') { expect(JSON.stringify(second)).not.toMatch(/[а-яё]/iu) }
    }
  }
})
