import { describe, expect, it } from 'vitest'
import { normalizePlateNumber, plateNumberSchema, validatePlateNumber, zRu } from '..'

describe('формат регистрационного номера', () => {
  it.each([
    ['A 123 BC 77', 'А123ВС77'],
    ['а123вс799', 'А123ВС799'],
    ['m\u00a0234\u00a0hy\u00a0102', 'М234НУ102'],
  ])('нормализует %s до %s', (input, expected) => {
    expect(normalizePlateNumber(input)).toBe(expected)
    expect(normalizePlateNumber(expected)).toBe(expected)
    expect(validatePlateNumber(input)).toBe(true)
    expect(plateNumberSchema().parse(input)).toBe(expected)
    expect(zRu.plateNumber().parse(input)).toBe(expected)
  })

  it('заменяет только разрешённые латинские двойники', () => {
    expect(normalizePlateNumber('abekmhopctyx zж!')).toBe('АВЕКМНОРСТУХZЖ!')
  })

  it.each([
    'Ж123ВС77',
    'A123BZ77',
    'A123BC-77',
    'A123BC7',
    'A123BC7777',
    '1234AB77',
    'AB123477',
    'А123ВС７７',
    '',
  ])('отклоняет значение другого формата: %s', (input) => {
    expect(validatePlateNumber(input)).toBe(false)
    expect(plateNumberSchema().safeParse(input).success).toBe(false)
  })
})
