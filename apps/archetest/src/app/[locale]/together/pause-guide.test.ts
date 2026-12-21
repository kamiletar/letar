import { expect, it } from 'vitest'
import { analyse } from './interactions'
import { kind } from './model'
import { pauseGuide, pauseMatch } from './pause-guide'

it.each(['ru', 'en'])('показывает согласованный возврат и меняет реплики при смене зрителя (%s)', (lang) => {
  const examples = kind.options.map((context) => pauseGuide(context, lang, true))
  expect(new Set(examples.map(({ mine }) => mine)).size).toBe(kind.options.length)
  for (const [index, context] of kind.options.entries()) {
    const guide = examples[index]
    expect(guide.intro).toMatch(lang === 'ru' ? /если оба готовы/i : /if you both want/i)
    expect(guide.mine).toMatch(lang === 'ru' ? /я .*(к |после )/i : /I’ll .*\b(by|after)\b/i)
    expect(guide.theirs).toMatch(lang === 'ru' ? /если/i : /if/i)
    expect(pauseGuide(context, lang, false)).toEqual({ ...guide, mine: guide.theirs, theirs: guide.mine })
  }
})

it.each(['ru', 'en'])('останавливает расспросы сразу и оставляет инициативу попросившему тишины (%s)', (lang) => {
  for (const context of kind.options) {
    for (const host of [true, false]) {
      const { details } = pauseGuide(context, lang, host)
      const boundary = details.find(({ title }) =>
        title === (lang === 'ru' ? 'Если просят остановиться' : 'When asked to stop')
      )
      expect(boundary?.text).toMatch(
        lang === 'ru' ? /сразу прекратите действие и расспросы/i : /stop the activity and the questions immediately/i,
      )
      expect(boundary?.text).toMatch(lang === 'ru' ? /не пишите.*попросивш/i : /don’t message.*person who asked/i)
      expect(boundary?.text).toMatch(lang === 'ru' ? /объяснить.*по желанию/i : /explain.*only if they want/i)
    }
  }
})

it('не назначает инициатора по оси или её баллу и связывает подсказку только с релевантным чтением', () => {
  const a = [{ code: 'AVD' as const, score: 81 }, { code: 'ALX' as const, score: 66 }]
  const b = [{ code: 'DIR' as const, score: 76 }]
  const [row] = analyse(a, b, 'couple', 'ru')
  const [swapped] = analyse(b, a, 'couple', 'ru')
  const [unrelated] = analyse([{ code: 'FAI', score: 80 }], [{ code: 'MAC', score: 75 }], 'couple', 'ru')
  const [otherFeedback] = analyse([a[0]], [{ code: 'OBC', score: 80 }], 'couple', 'ru')
  const general = pauseGuide('couple', 'ru', true)
  const guide = pauseGuide('couple', 'ru', true, row)
  expect(pauseMatch(row)).toBe(true)
  expect(pauseMatch(swapped)).toBe(true)
  expect(pauseMatch(unrelated)).toBe(false)
  expect(pauseMatch(otherFeedback)).toBe(false)
  expect(guide.mine).toBe(general.mine)
  expect(guide.theirs).toBe(general.theirs)
  expect(guide.details.at(-1)?.title).toBe('Если трудно подобрать слова')
  expect(pauseGuide('couple', 'ru', false, swapped)).toEqual({ ...guide, mine: guide.theirs, theirs: guide.mine })
  expect(pauseGuide('couple', 'ru', true, unrelated)).toEqual(general)
})

it('сохраняет запасные шаги и право обоих пересмотреть решение', () => {
  const { details } = pauseGuide('work', 'ru', true)
  const text = details.map((detail) => detail.text).join('\n')
  expect(text).toContain('Пока не знаю')
  expect(text).toContain('Если срок уже прошёл')
  expect(text).toContain('в общем документе')
  expect(text).toContain('только потом')
  expect(text).toContain('терпеть')
  expect(text).toContain('уступили после уговоров')
  expect(text).toContain('один раз предложите паузу')
  expect(text).toMatch(/у каждого/i)
})

it.each(['ru', 'en'])('совет по общей уязвимости не отправляет сообщение вопреки просьбе о тишине (%s)', (lang) => {
  const profile = [{ code: 'AVD' as const, score: 80 }]
  const [row] = analyse(profile, profile, 'couple', lang)
  expect(row.mine).toBe(row.theirs)
  expect(row.mine).toMatch(lang === 'ru' ? /если оба готовы.*один из вас/i : /if you both want.*one of you/i)
  expect(row.mine).toMatch(lang === 'ru' ? /попросил не писать.*оставьте/i : /asked you not to message.*leave/i)
})
