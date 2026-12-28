import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import enMessages from '../../../../messages/en.json'
import ruMessages from '../../../../messages/ru.json'
import { BANK_SCORING_DATA } from '../_lib/scoring-core'
import { PROFILE_SCALE_COUNT, TOTAL_QUESTIONS } from './bank-stats'
import { bankV5Additions } from './bank-v5'
import { getExperience } from './experience-chapters'
import maxScoresData from './max-scores-per-question.json'
import { SCORED_SCALE_CODES } from './personality-types'

/**
 * Страховка единственного источника истины (см. bank-stats.ts): числа в публичных
 * текстах берутся из констант, а константы сверяются здесь с реальными данными.
 * Импорт тяжёлого справочника допустим только в тесте — в рантайм он не попадает.
 */
describe('bank-stats', () => {
  it('TOTAL_QUESTIONS совпадает со справочником максимумов', () => {
    expect(TOTAL_QUESTIONS).toBe(maxScoresData.metadata.total_questions + bankV5Additions.length)
    expect(TOTAL_QUESTIONS).toBe(Object.keys(maxScoresData.per_question_max).length + bankV5Additions.length)
  })

  it.each(['ru', 'en'] as const)('%s: главы и справка специалиста указывают объём актуальной редакции', (lang) => {
    const totals = BANK_SCORING_DATA.totalRelevantByScale
    const chapters = {
      focus: ['INA', 'HYI'],
      closeness: ['AAX', 'AAV'],
      fairness: ['HON'],
      body: ['RES_PHYS'],
      resonance: ['RES_AFF'],
      interests: ['SPEC_INT'],
    } as const
    for (const theme of Object.keys(chapters) as (keyof typeof chapters)[]) {
      const limit = getExperience(theme, lang).limit
      for (const code of chapters[theme]) {
        expect(limit, code).toContain(String(totals[code]))
      }
    }
    const { portions, reading } = (lang === 'ru' ? ruMessages : enMessages).forProfessionals
    expect(portions.p1).not.toMatch(/девять|nine items/)
    expect(reading.newScales).toContain(String(totals.INA))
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
