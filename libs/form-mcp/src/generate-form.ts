import { z } from 'zod/v4'

import { isSupportedValidation } from './generated-validation.js'

const text = { kind: 'string', initial: "''", required: ".min(1, 'Required field')" } satisfies FieldTemplate
const number = {
  kind: 'number',
  initial: '0 as number | undefined',
  optional: '.optional()',
} satisfies FieldTemplate
const boolean = { kind: 'boolean', initial: 'false' } satisfies FieldTemplate
const date = {
  kind: 'date',
  initial: 'undefined as Date | undefined',
  initialWithoutSchema: 'undefined as string | undefined',
  optional: '.optional()',
} satisfies FieldTemplate
const selection = { ...text, selection: true }

interface FieldTemplate {
  kind: 'string' | 'number' | 'boolean' | 'date'
  initial: string
  initialWithoutSchema?: string
  required?: string
  optional?: string
  requiredProp?: boolean
  selection?: boolean
}

const templates = {
  String: text,
  Textarea: text,
  Password: text,
  Phone: { ...text, requiredProp: false },
  Number: number,
  NumberInput: number,
  Date: date,
  Checkbox: boolean,
  Switch: boolean,
  Select: selection,
  Combobox: selection,
} satisfies Record<string, FieldTemplate>

const types = Object.keys(templates) as [keyof typeof templates, ...(keyof typeof templates)[]]
const field = z.object({
  name: z.string().regex(/^[A-Za-z_$][\w$]*$/).refine((name) => name !== '__proto__'),
  type: z.enum(types).describe('Supported core Form.Field component'),
  label: z.string(),
  required: z.boolean().optional(),
  validation: z.string().max(256).optional().describe(
    'Supported Zod method chain with literal arguments, e.g. email() or min(0)',
  ),
  options: z.array(z.object({ value: z.string(), label: z.string() })).optional().describe(
    'Static options for Select and Combobox',
  ),
}).superRefine(({ type, validation }, ctx) => {
  if (validation?.trim() && !isSupportedValidation(validation, templates[type].kind)) {
    ctx.addIssue({
      code: 'custom',
      path: ['validation'],
      message: 'Unsupported Zod method or arguments for this field type',
    })
  }
})

export const generateFormInput = z.object({
  fields: z.array(field).refine((fields) => new Set(fields.map(({ name }) => name)).size === fields.length, {
    message: 'Field names must be unique',
  }),
  formName: z.string().regex(/^[A-Z][\w$]*$/).refine((name) => name !== 'LetarForm' && name !== 'Date').optional()
    .describe(
      'React component name, e.g. ContactForm',
    ),
  withSchema: z.boolean().optional().describe('Generate a Zod schema'),
})

export function generateFormCode({
  fields,
  formName = 'MyForm',
  withSchema = true,
}: z.infer<typeof generateFormInput>): string {
  const lines = [
    "'use client'",
    '',
    "import { Form as LetarForm } from '@letar/forms'",
  ]
  if (withSchema) {
    lines.push("import { z } from 'zod/v4'", '', 'const schema = z.object({')
    for (const { name, type, required, validation } of fields) {
      const template: FieldTemplate = templates[type]
      const restriction = required ? template.required : undefined
      const extra = validation?.trim() ? `.${validation.trim()}` : ''
      const optional = required ? '' : template.optional ?? ''
      lines.push(`  ${JSON.stringify(name)}: z.${template.kind}()${restriction ?? ''}${extra}${optional},`)
    }
    lines.push('})')
  }

  lines.push('', 'const initialValue = {')
  for (const { name, type } of fields) {
    const template: FieldTemplate = templates[type]
    const initial = withSchema ? template.initial : template.initialWithoutSchema ?? template.initial
    lines.push(`  ${JSON.stringify(name)}: ${initial},`)
  }
  lines.push(
    '}',
    '',
    `export function ${formName}({ onSubmit }: { onSubmit: (value: typeof initialValue) => void | Promise<void> }) {`,
    '  return (',
    `    <LetarForm${withSchema ? ' schema={schema}' : ''} initialValue={initialValue} onSubmit={onSubmit}>`,
  )
  for (const { name, type, label, required, options } of fields) {
    const template: FieldTemplate = templates[type]
    const requiredProp = template.requiredProp === false ? '' : ` required={${required ?? false}}`
    const optionsProp = template.selection ? ` options={${JSON.stringify(options ?? [])}}` : ''
    lines.push(
      `      <LetarForm.Field.${type} name={${JSON.stringify(name)}} label={${
        JSON.stringify(label)
      }}${requiredProp}${optionsProp} />`,
    )
  }
  lines.push('      <LetarForm.Button.Submit>Save</LetarForm.Button.Submit>', '    </LetarForm>', '  )', '}')
  return lines.join('\n') + '\n'
}
