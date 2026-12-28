import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import enMessages from '../../../../messages/en.json'
import ruMessages from '../../../../messages/ru.json'
import { PROFILE_SCALE_COUNT, TOTAL_QUESTIONS } from './bank-stats'
import maxScoresData from './max-scores-per-question.json'
import { SCORED_SCALE_CODES } from './personality-types'

/**
 * Страховка единственного источника истины (см. bank-stats.ts): числа в публичных
 * текстах берутся из констант, а константы сверяются здесь с реальными данными.
 * Импорт тяжёлого справочника допустим только в тесте — в рантайм он не попадает.
 */
describe('bank-stats', () => {
  it('TOTAL_QUESTIONS совпадает со справочником максимумов', () => {
    expect(TOTAL_QUESTIONS).toBe(maxScoresData.metadata.total_questions)
    expect(TOTAL_QUESTIONS).toBe(Object.keys(maxScoresData.per_question_max).length)
  })

  it('счётчики шкал выводятся из списков, а не дублируют их', () => {
    expect(PROFILE_SCALE_COUNT).toBe(SCORED_SCALE_CODES.length)
    expect(new Set(SCORED_SCALE_CODES).size).toBe(PROFILE_SCALE_COUNT)
  })

  it.each(['ru', 'en'] as const)('%s: пояснения и экспорт принимают оба размера профиля', (locale) => {
    const t = createTranslator({
      locale,
      namespace: 'forProfessionals',
      messages: locale === 'ru' ? ruMessages : enMessages,
    })
    for (const coreScales of [27, 30]) {
      const intro = t('about.p1', { coreScales, totalQuestions: TOTAL_QUESTIONS })
      for (const text of [intro, t('methodology.core', { coreScales }), t('export.contents', { coreScales })]) {
        expect(text).toContain(coreScales + (locale === 'ru' ? ' шкал' : ' scales'))
      }
    }
  })

  it('для нынешних 30 шкал в публичных подстановках используется форма «шкал»', () => {
    expect(PROFILE_SCALE_COUNT).toBe(30)
    expect(ruMessages.meta.description).toContain('{coreScales} шкал')
    expect(ruMessages.forProfessionals.about.p1).toContain('{coreScales} шкал')
  })
})
