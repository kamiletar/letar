import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { getProfileDefinitionKey, isFocusScale } from '../_lib/profile-sections'
import { ALL_SCALE_CODES, getScaleName } from './personality-types'
import { SCALE_GUIDE } from './scale-guide'

describe('Справочник шкал', () => {
  it('содержит ровно одну статью на каждый основной код', () => {
    expect(Object.keys(SCALE_GUIDE).sort()).toEqual([...ALL_SCALE_CODES].sort())
  })

  it.each(['ru', 'en'] as const)('%s: все определения, имена и три части статьи заполнены', (locale) => {
    const t = createTranslator({ locale, namespace: 'profileSections', messages: locale === 'ru' ? ru : en })
    for (const code of ALL_SCALE_CODES) {
      const key = getProfileDefinitionKey(code)
      expect(t.has(key), code).toBe(true)
      expect(t(key), code).not.toMatch(/^profileSections\./)
      const name = isFocusScale(code)
        ? t(`scales.${code}.label`)
        : getScaleName(code, { audience: 'user' }, locale === 'ru')
      expect(name.trim(), code).not.toBe('')
      expect(SCALE_GUIDE[code][locale]).toHaveLength(3)
      for (const paragraph of SCALE_GUIDE[code][locale]) {
        expect(paragraph.trim().length, code).toBeGreaterThan(20)
      }
    }
  })
})
