import { connectedClient as connectMcp, expectValidationError, textOf } from '@letar/mcp-test-kit'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { createFormMcpServer } from './index.js'

/**
 * У `@letar/form-mcp` нет внешнего HTTP-клиента для мока (как у studio-mcp) — сервер читает
 * локальные markdown-доки через `loadDocs(docsPath)`. Используем реальный `libs/forms/docs` —
 * тот же путь, что уже применяется в `field-registry.integration.spec.ts` и
 * `doc-field-count.integration.spec.ts`: он стабилен (часть монорепо, не внешний ресурс) и даёт
 * честную интеграционную проверку вместо fixture-каталога с придуманными данными.
 */
const docsPath = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..', 'forms', 'docs')

function connectedClient() {
  return connectMcp(() => createFormMcpServer({ docsPath }))
}

describe('createFormMcpServer', () => {
  describe('list_fields', () => {
    it('без фильтра возвращает список всех полей из fields.md', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({ name: 'list_fields', arguments: {} })

      expect(result.isError).toBeFalsy()
      const parsed = JSON.parse(textOf(result)) as Array<{ name: string; fullName: string }>
      expect(parsed.length).toBeGreaterThan(0)
      expect(parsed.some((f) => f.name === 'String')).toBe(true)
    })

    it('с фильтром по категории возвращает только поля этой категории', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({ name: 'list_fields', arguments: { category: 'text' } })

      expect(result.isError).toBeFalsy()
      const parsed = JSON.parse(textOf(result)) as Array<{ category: string }>
      expect(parsed.length).toBeGreaterThan(0)
      expect(parsed.every((f) => f.category === 'text')).toBe(true)
    })
  })

  describe('get_field_props', () => {
    it('успешный вызов возвращает описание существующего поля', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({ name: 'get_field_props', arguments: { fieldType: 'String' } })

      expect(result.isError).toBeFalsy()
      const parsed = JSON.parse(textOf(result)) as { name: string; fullName: string }
      expect(parsed.name).toBe('String')
      expect(parsed.fullName).toBe('Form.Field.String')
    })

    it('MD1: Select и Combobox отдают пропсы зависимых полей', async () => {
      const { client } = await connectedClient()

      for (const fieldType of ['Select', 'Combobox']) {
        const result = await client.callTool({ name: 'get_field_props', arguments: { fieldType } })
        expect(result.isError).toBeFalsy()
        const parsed = JSON.parse(textOf(result)) as { props?: Array<{ name: string }> }
        const names = (parsed.props ?? []).map((p) => p.name)
        expect(names, fieldType).toEqual(
          expect.arrayContaining([
            'dependsOn',
            'depsReady',
            'clearOnParentChange',
            'disableWhenParentEmpty',
            'placeholderWhenDisabled',
          ]),
        )
      }
    })

    it('Address описывает источники подсказок, фильтры и оба формата значения', async () => {
      const { client } = await connectedClient()
      const result = await client.callTool({ name: 'get_field_props', arguments: { fieldType: 'Address' } })

      expect(result.isError).toBeFalsy()
      const parsed = JSON.parse(textOf(result)) as {
        fullName: string
        props?: Array<{
          name: string
          default?: string
          description: string
        }>
      }
      expect(parsed.fullName).toBe('Form.Field.Address')
      expect(parsed.props?.map((prop) => prop.name).sort()).toEqual(
        ['debounceMs', 'locations', 'minChars', 'provider', 'token', 'valueOnly'],
      )
      expect(parsed.props).toEqual(expect.arrayContaining([
        expect.objectContaining({ name: 'minChars', default: '3' }),
        expect.objectContaining({ name: 'debounceMs', default: '300' }),
        expect.objectContaining({
          name: 'valueOnly',
          default: 'false',
          description: expect.stringMatching(/string.*AddressValue.*\{ value: text \}/),
        }),
      ]))
    })

    it('Schedule описывает видимые дни, копирование, подписи и начальное время', async () => {
      const { client } = await connectedClient()
      const result = await client.callTool({ name: 'get_field_props', arguments: { fieldType: 'Schedule' } })

      expect(result.isError).toBeFalsy()
      const parsed = JSON.parse(textOf(result)) as {
        fullName: string
        props?: Array<{
          name: string
          default?: string
          description: string
        }>
      }
      expect(parsed.fullName).toBe('Form.Field.Schedule')
      expect(parsed.props?.map((prop) => prop.name).sort()).toEqual([
        'copyToWeekdaysLabel',
        'dayNames',
        'days',
        'defaultCloseTime',
        'defaultOpenTime',
        'defaultSchedule',
        'offLabel',
        'showCopyToWeekdays',
        'tooltip',
      ])
      expect(parsed.props).toEqual(expect.arrayContaining([
        expect.objectContaining({ name: 'defaultOpenTime', default: '09:00' }),
        expect.objectContaining({ name: 'defaultCloseTime', default: '18:00' }),
        expect.objectContaining({
          name: 'showCopyToWeekdays',
          default: 'true',
          description: expect.stringMatching(/visible Tuesday–Friday/),
        }),
      ]))
    })

    it('несуществующее поле — доменная ошибка isError, не Zod-валидация', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({
        name: 'get_field_props',
        arguments: { fieldType: 'НесуществующееПоле' },
      })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toContain('not found')
      expect(textOf(result)).not.toContain('Input validation error')
    })
  })

  describe('get_field_example', () => {
    it('успешный вызов возвращает пример кода для существующего поля', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({ name: 'get_field_example', arguments: { fieldType: 'String' } })

      expect(result.isError).toBeFalsy()
      expect(textOf(result)).toContain('Form.Field.String')
    })

    it('регистрирует ScheduleIntervals из корневого пакета и использует AppForm в примере', async () => {
      const { client } = await connectedClient()
      const result = await client.callTool({ name: 'get_field_example', arguments: { fieldType: 'ScheduleIntervals' } })

      expect(result.isError).toBeFalsy()
      const example = textOf(result)
      expect(example).toContain("import { ScheduleIntervalsField } from '@letar/forms'")
      expect(example).toContain('extraFields: { ScheduleIntervals: ScheduleIntervalsField }')
      expect(example).toContain('<AppForm.Field.ScheduleIntervals name=')
    })
  })

  describe('get_directives', () => {
    it('без аргументов возвращает все директивы @form.*', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({ name: 'get_directives', arguments: {} })

      expect(result.isError).toBeFalsy()
      const parsed = JSON.parse(textOf(result))
      expect(Array.isArray(parsed)).toBe(true)
    })
  })

  describe('get_directives — form.dependsOn (MD1)', () => {
    it('директива form.dependsOn отдаётся с проверками плагина', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({ name: 'get_directives', arguments: { directive: 'dependsOn' } })

      expect(result.isError).toBeFalsy()
      const [directive] = JSON.parse(textOf(result)) as Array<{ metaKey: string; description: string }>
      expect(directive.metaKey).toBe('form.dependsOn')
      expect(directive.description).toContain('cycle')
    })
  })

  describe('get_form_pattern', () => {
    it('MD1: паттерн dependent-select доступен по имени', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({ name: 'get_form_pattern', arguments: { pattern: 'dependent-select' } })

      expect(result.isError).toBeFalsy()
      expect(textOf(result)).toContain('dependsOn="countryId"')
      expect(textOf(result)).toContain('errorMap.onServer')
    })

    it('успешный вызов возвращает известный паттерн', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({ name: 'get_form_pattern', arguments: { pattern: 'crud-create' } })

      expect(result.isError).toBeFalsy()
      expect(textOf(result)).toContain('CRUD')
      expect(textOf(result)).toContain('<Form schema={CreateSchema}')
      expect(textOf(result)).not.toContain('useAppForm')
    })

    it('неизвестный паттерн — доменная ошибка isError со списком доступных', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({ name: 'get_form_pattern', arguments: { pattern: 'no-such-pattern' } })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toContain('not found')
    })
  })

  describe('generate_form', () => {
    it('успешный вызов генерирует код формы по описанию полей', async () => {
      const { client } = await connectedClient()

      const result = await client.callTool({
        name: 'generate_form',
        arguments: {
          fields: [{
            name: 'email',
            type: 'String',
            label: 'Email',
            required: true,
            validation: 'trim().min(2, "Too short").email()',
          }],
          formName: 'ContactForm',
        },
      })

      expect(result.isError).toBeFalsy()
      const code = textOf(result)
      expect(code).toContain('ContactForm')
      expect(code).toContain('Form.Field.String')
      expect(code).toContain('initialValue={initialValue} onSubmit={onSubmit}')
      expect(code).toContain('schema={schema}')
      expect(code).toContain('trim().min(2, "Too short").email()')
    })

    it('withSchema: false пропускает Zod, сохраняя поля и обработчик', async () => {
      const { client } = await connectedClient()
      const result = await client.callTool({
        name: 'generate_form',
        arguments: { withSchema: false, fields: [{ name: 'note', type: 'Textarea', label: 'Текст "цитаты"' }] },
      })

      expect(result.isError).toBeFalsy()
      expect(textOf(result)).toContain('Form.Field.Textarea')
      expect(textOf(result)).toContain('onSubmit={onSubmit}')
      expect(textOf(result)).not.toContain('zod/v4')
      expect(textOf(result)).not.toContain('schema={schema}')
    })

    it.each(['min(2); console.log("side effect")', 'min(() => 2)', 'trim("лишний аргумент")', 'int()'])(
      'отклоняет неподдерживаемую цепочку %s',
      async (validation) => {
        const { client } = await connectedClient()
        await expectValidationError(client, 'generate_form', {
          fields: [{ name: 'email', type: 'String', label: 'Email', validation }],
        })
      },
    )

    it('ошибка валидации — отсутствует обязательное поле fields', async () => {
      const { client } = await connectedClient()

      await expectValidationError(client, 'generate_form', { formName: 'ContactForm' })
    })
  })
})
