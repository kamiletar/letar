import { expect, test } from 'bun:test'
import { makeSchema, parseFields } from '../src/lib/playground'

test('Песочница меняет правило длины и отклоняет неоднозначную схему', () => {
  const item = { name: 'name', type: 'text', min: 4, label: 'Имя' }
  const schema = makeSchema(parseFields(JSON.stringify([item])), 'ru')
  expect(schema.safeParse({ name: 'Анна' }).success).toBe(true)
  expect(schema.safeParse({ name: 'Аня' }).success).toBe(false)
  for (
    const bad of [
      '{',
      '[]',
      JSON.stringify([item, item]),
      JSON.stringify(Array(11).fill(item)),
      ...[{ type: 'script' }, { name: '__proto__' }, { name: 'constructor' }, { name: 'a.b' }, { type: 'email' }, {
        min: -1,
      }].map((change) => JSON.stringify([{ ...item, ...change }])),
    ]
  ) {
    expect(() => parseFields(bad)).toThrow()
  }
})
