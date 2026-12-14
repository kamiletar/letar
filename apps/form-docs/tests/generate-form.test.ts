import { expect, test } from 'bun:test'
import { generateForm } from '../src/lib/generate-form'
import { parseFields, schemaCode } from '../src/lib/playground'
test('Код TSX содержит только схему и пустые значения', () => {
  const fields = parseFields(
    JSON.stringify([{ name: 'name', type: 'text', min: 4, label: '"\n<Example>' }, {
      name: 'email',
      type: 'email',
      label: 'Email',
    }]),
    'ru',
  )
  const source = generateForm(fields, 'ru')
  expect(source).toBe(generateForm(fields, 'ru'))
  expect(source).toContain(schemaCode(fields, 'ru'))
  expect(source).toContain(JSON.stringify('"\n<Example>'))
  expect(source).toContain('.min(4,')
  expect(source).not.toContain('anna@example.org')
  expect(source).toContain('@letar/forms')
  expect(source).toContain('const initialValue = {\n  "name": "",\n  "email": ""\n}')
})

test('Английские подписи и ошибки совпадают с текущей схемой', () => {
  const source = generateForm([{ name: 'name', type: 'text', min: 4, label: 'Name' }], 'en')
  expect(source).toContain('Minimum characters: 4')
  expect(source).toContain('locale="en"')
  expect(source).toContain('Validation passed')
})
