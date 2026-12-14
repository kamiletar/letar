import { z } from 'zod/v4'

const identifier = z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,47}$/).refine((name) =>
  !Object.hasOwn(Object.prototype, name) && !['prototype', 'then', 'toJSON'].includes(name)
)
const common = { name: identifier, label: z.string().trim().min(1).max(120) }
const model = z.array(z.discriminatedUnion('type', [
  z.strictObject({ ...common, type: z.literal('text'), min: z.number().int().min(0).max(500) }),
  z.strictObject({ ...common, type: z.literal('email') }),
])).min(1).max(10)
export type PlaygroundField = z.infer<typeof model>[number]
export type Locale = 'ru' | 'en'

export function parseFields(input: string, lang: Locale = 'en') {
  const ru = lang === 'ru'
  let raw: unknown
  try {
    raw = JSON.parse(input)
  } catch {
    throw new Error(ru ? 'Проверьте синтаксис JSON.' : 'Check your JSON syntax.')
  }
  const parsed = model.safeParse(raw)
  if (!parsed.success) {
    throw new Error(
      ru
        ? 'Нужно от 1 до 10 полей. Укажите ключ латиницей, подпись, тип text с целым min от 0 до 500 или email без min.'
        : 'Use 1–10 fields with a safe Latin key, label and type text with integer min from 0 to 500 or email without min.',
    )
  }
  if (new Set(parsed.data.map((field) => field.name)).size !== parsed.data.length) {
    throw new Error(ru ? 'Ключи полей должны быть уникальными.' : 'Field keys must be unique.')
  }
  return parsed.data
}

function errorMessage(field: PlaygroundField, lang: Locale) {
  if (field.type === 'email') { return lang === 'ru' ? 'Проверьте адрес почты' : 'Check your email address' }
  return lang === 'ru' ? 'Минимум символов: ' + field.min : 'Minimum characters: ' + field.min
}

export function makeSchema(fields: PlaygroundField[], lang: Locale) {
  return z.object(Object.fromEntries(fields.map((field) => {
    const error = errorMessage(field, lang)
    const rule = field.type === 'email' ? z.email(error) : z.string().trim().min(field.min, error)
    return [field.name, rule.meta({ ui: { title: field.label } })]
  })))
}

export function schemaCode(fields: PlaygroundField[], lang: Locale) {
  return 'z.object({\n' + fields.map((field) => {
    const error = JSON.stringify(errorMessage(field, lang))
    const rule = field.type === 'email'
      ? 'z.email(' + error + ')'
      : 'z.string().trim().min(' + field.min + ', ' + error + ')'
    return '  ' + field.name + ': ' + rule + '.meta({ ui: { title: ' + JSON.stringify(field.label) + ' } }),'
  }).join('\n') + '\n})'
}
