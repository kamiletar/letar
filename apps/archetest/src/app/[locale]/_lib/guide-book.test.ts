import { expect, it } from 'vitest'
import { ALL_SCALE_CODES } from '../_data/personality-types'
import { composeGuide, guideGraphicAxes } from './guide-book'
import { buildGuideProfile } from './guide-profile'

const base = {
  source: 'cumulative',
  date: null,
  bankVersion: 4,
  scoringVersion: 2,
  visibleCodes: ALL_SCALE_CODES,
  relevantCounts: { SZD: 22, INA: 7, HYI: 8, DPR: 40, AAX: 10 },
  scores: { SZD: 84 },
} as const
it.each(['ru', 'en'] as const)('самодостаточная короткая версия, личное отдельно, %s', (lang) => {
  const one = composeGuide(buildGuideProfile(base), lang, 'self')
  const both = composeGuide(
    buildGuideProfile({ ...base, scores: { ...base.scores, INA: 78, HYI: 81, DPR: 90, AAX: 80 } }),
    lang,
    'self',
  )
  expect(one.chapters.map((s) => s.id)).toEqual(['quiet'])
  expect(one.summary).not.toBe(both.summary)
  expect(both.chapters.map((s) => s.id)).toEqual(['quiet', 'conversation', 'relationship', 'period'])
  expect(both.summary).not.toContain(both.chapters[2].observation)
  expect(both.summary).not.toContain(both.chapters[3].observation)
  expect(both.chapters[1].basis.map((b) => b.code)).toEqual(expect.arrayContaining(['SZD', 'INA', 'HYI']))
  expect(both.chapters[1].tentative).toBe(true)
  expect(composeGuide(buildGuideProfile({ ...base, scores: {} }), lang, 'self')).toMatchObject({
    chapters: [],
    summary: '',
  })
})
it('оставляет автору его слова, скрывает исключённую тему и не переносит собственную заметку в другой контекст', () => {
  const profile = buildGuideProfile({
    ...base,
    authorWords: [{ topic: 'pause', audience: 'self', text: 'Пишу позже', revision: 1 }],
  })
  const self = composeGuide(profile, 'ru', 'self', ['quiet'])
  expect(self.chapters.map((s) => s.id)).toEqual(['pause'])
  expect(self.summary).toBe('Пишу позже')
  expect(JSON.stringify(composeGuide(profile, 'ru', 'close'))).not.toContain('Пишу позже')
})

it('включает по выбору измеренный ноль и исключает правки, скрытые темы, состояние и личную связь', () => {
  const data = buildGuideProfile({
    ...base,
    scores: { ...base.scores, INA: 74, DPR: 88, AAX: 81, KAN: 0 },
    relevantCounts: { ...base.relevantCounts, KAN: 9 },
    authorWords: [{ topic: 'conversation', audience: 'self', revision: 1, text: 'Свой абзац' }],
  })
  const book = composeGuide(data, 'ru', 'self', ['quiet'])
  expect(guideGraphicAxes(data, ['quiet'], book.chapters).map((a) => a.code)).toEqual(['KAN'])
})

it('открывает предварительную главу с одного ответа только в личной версии', () => {
  const profile = buildGuideProfile({ ...base, relevantCounts: { SZD: 1 } })
  expect(composeGuide(profile, 'ru', 'self').chapters).toMatchObject([{ id: 'quiet', tentative: true }])
  expect(composeGuide(profile, 'ru', 'close').chapters).toEqual([])
  expect(composeGuide(profile, 'ru', 'self', ['quiet']).chapters).toEqual([])
  expect(composeGuide(buildGuideProfile({ ...base, relevantCounts: { SZD: 0 } }), 'ru', 'self').chapters).toEqual([])
})
