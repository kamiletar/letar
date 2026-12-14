import { describe, expect, test } from 'bun:test'

import { catalogFields, createInitialValues, fieldsByGroup, previewValues, Schema } from './catalog'

describe('Каталог полей', () => {
  test('каждому ключу схемы соответствует одно поле и начальное значение', () => {
    const keys = Object.keys(Schema.shape).sort()
    expect(Object.values(fieldsByGroup).flatMap(Object.keys).sort()).toEqual(keys)
    expect(Object.keys(createInitialValues()).sort()).toEqual(keys)
    expect(catalogFields.toSorted()).toEqual(keys)
  })

  test('групповой и полный предпросмотр скрывают чувствительные значения', () => {
    const hidden = ['password', 'securePassword', 'passport', 'pin', 'otp', 'files', 'phone', 'address']
    const values = Object.fromEntries(hidden.map((key) => [key, 'private-value']))
    values.name = 'visible'
    values.unknown = 'private-value'
    for (const fields of [catalogFields, ...Object.values(fieldsByGroup).map(Object.keys)]) {
      const json = previewValues(values, fields)
      expect(json).not.toContain('private-value')
      const result = JSON.parse(json)
      for (const key of hidden.filter((key) => fields.includes(key))) {
        expect(result[key]).toBe('[hidden]')
      }
      if (fields.includes('name')) { expect(result.name).toBe('visible') }
      else { expect(result).not.toHaveProperty('name') }
    }
  })
})
