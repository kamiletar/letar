import { expect, it } from 'vitest'
import { careGuide, careMatch } from './care-guide'
import { analyse } from './interactions'
import { kind } from './model'

it('при тех же профилях различает сверку, перенос и повторные пропуски без напоминаний за другого', () => {
  const profile = [{ code: 'FAI' as const, score: 65 }]
  const [active] = analyse(profile, profile, 'home', 'ru')
  const home = careGuide('home', 'ru', true, active)
  expect(home.mine).toContain('пятницу до обеда')
  expect(home.theirs).toContain('переезд')
  const text = home.details.map((detail) => detail.text).join(' ')
  expect(text).toContain('обещание выполнено')
  expect(text).toContain('забыл')
  expect(text).toContain('непредвиденное')
  expect(text).toContain('в субботу в десять')
  expect(text).toContain('пересмотреть')
  expect(text).toContain('помощи')
  expect(text).not.toContain('напоминайте')
})

it('различает общее дело, дом и передачу работы с признанием вклада', () => {
  const contexts = kind.options.map((context) => careGuide(context, 'en', true))
  expect(new Set(contexts.map((guide) => guide.mine)).size).toBeGreaterThanOrEqual(3)
  const work = careGuide('work', 'en', true)
  const text = work.details.map((detail) => detail.text).join(' ')
  expect(text).toContain('Thanks')
  expect(text).toContain('who approves the artwork')
  expect(text).toContain('ask a colleague to cover')
  expect(text).toContain('Monday at ten')
})

it('связывает с советом доступные оси радара и триад и сохраняет условный пример без них', () => {
  const [checks] = analyse([{ code: 'PAR', score: 80 }], [{ code: 'PAR', score: 0 }], 'work', 'ru')
  const [decision] = analyse([{ code: 'KAN', score: 60 }], [{ code: 'ANT', score: 80 }], 'work', 'ru')
  const [space] = analyse([{ code: 'SZD', score: 80 }], [{ code: 'HIS', score: 80 }], 'work', 'ru')
  expect(careMatch(checks)).toBe(true)
  expect(careMatch(decision)).toBe(true)
  expect(careMatch(space)).toBe(false)
  const example = careGuide('work', 'ru', true)
  expect(careGuide('work', 'ru', true, space)).toEqual(example)
  const trust = careGuide('work', 'ru', true, checks)
  const choice = careGuide('work', 'ru', true, decision)
  expect(trust.details).not.toEqual(choice.details)
  for (const guide of [trust, choice]) {
    expect(guide.mine).toBe(example.mine)
    expect(guide.details).toHaveLength(example.details.length + 1)
    expect(JSON.stringify(guide)).not.toMatch(/%|надёжн|честност/)
  }
})

it('при смене зрителя инициатор сверки тот же независимо от выраженности доверия', () => {
  for (const lang of ['ru', 'en']) {
    for (const context of kind.options) {
      const a = [{ code: 'FAI' as const, score: 75 }]
      const b = [{ code: 'MAC' as const, score: 84 }]
      const first = careGuide(context, lang, true, analyse(a, b, context, lang).find(careMatch))
      const second = careGuide(context, lang, false, analyse(b, a, context, lang).find(careMatch))
      expect(first.mine).not.toBe(first.theirs)
      expect(first.mine).toMatch(lang === 'ru' ? /^«.+»\.?$/u : /^“.+”$/u)
      expect(first.theirs).toMatch(lang === 'ru' ? /^«.+»\.?$/u : /^“.+”$/u)
      expect(second).toEqual({ ...first, mine: first.theirs, theirs: first.mine })
      if (lang === 'en') { expect(JSON.stringify(second)).not.toMatch(/[а-яё]/iu) }
    }
  }
})
