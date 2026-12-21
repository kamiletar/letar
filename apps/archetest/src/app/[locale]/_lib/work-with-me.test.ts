import { describe, expect, it } from 'vitest'
import { buildWorkSuggestions } from './work-with-me'

describe('Рабочие договорённости по личному профилю', () => {
  it('показывает предварительный пример по короткой INA и пример из тёмной триады', () => {
    const profile = { scores: { INA: 86, MAC: 76 }, relevantCounts: { INA: 7, MAC: 22 }, locale: 'ru' as const }
    const [focus, strategy] = buildWorkSuggestions(profile)
    expect(focus).toMatchObject({ code: 'INA', preliminary: true })
    expect(strategy).toMatchObject({ code: 'MAC', preliminary: false })
    expect(buildWorkSuggestions({ ...profile, confidence: { INA: 'insufficient' } })).toEqual([strategy])
    expect(buildWorkSuggestions({ ...profile, relevantCounts: { INA: 4 } })).toMatchObject([{
      code: 'INA',
      preliminary: true,
    }])
  })
  it('показывает рабочие ситуации и их основания в обеих локалях', () => {
    const scores = { INA: 83, OBC: 70, AVD: 74, ALX: 81, KAN: 88 }
    const relevantCounts = { INA: 15, OBC: 17, AVD: 19, ALX: 23, KAN: 32 }
    const ru = buildWorkSuggestions({ scores, relevantCounts, locale: 'ru' })
    const en = buildWorkSuggestions({ scores, relevantCounts, locale: 'en' })
    expect(ru.map(({ code, score, answered }) => ({ code, score, answered }))).toEqual([
      { code: 'INA', score: 83, answered: 15 },
      { code: 'OBC', score: 70, answered: 17 },
      { code: 'AVD', score: 74, answered: 19 },
      { code: 'ALX', score: 81, answered: 23 },
      { code: 'KAN', score: 88, answered: 32 },
    ])
    expect(ru.map(({ title }) => title)).toEqual([
      'Фокус и время статуса',
      'Ясная задача',
      'Обратная связь',
      'Пауза в обсуждении',
      'Договорённости и исключения',
    ])
    expect(en[0].phrase).toContain('update at 3')
    expect(en[4].phrase).toContain('apply the same rule')
  })

  it('различает ноль, пропуск, низкое покрытие и явно низкую уверенность', () => {
    expect(
      buildWorkSuggestions({
        scores: { INA: 90, OBC: 0, AVD: 90, ALX: 91, KAN: 90 },
        relevantCounts: { INA: 3, OBC: 30, AVD: 30, ALX: 30 },
        confidence: { AVD: 'low', ALX: 'insufficient' },
        locale: 'ru',
      }).map(({ code, preliminary }) => [code, preliminary]).sort(),
    ).toEqual([['AVD', true], ['INA', true]])
    expect(
      buildWorkSuggestions({
        scores: { KAN: 85, OBC: 61, INA: 88 },
        relevantCounts: { KAN: 15, OBC: 30, INA: 15.5 },
        locale: 'ru',
      }).map(({ code }) => code),
    ).toEqual(['KAN'])
  })

  it('не использует оценки без счётчиков и шкалы без рабочей подсказки', () => {
    expect(buildWorkSuggestions({ scores: { KAN: 89, INA: 86 }, locale: 'en' })).toEqual([])
    expect(
      buildWorkSuggestions({ scores: { BAR: 100 }, relevantCounts: { BAR: 30 }, locale: 'en' }),
    ).toEqual([])
  })
})
