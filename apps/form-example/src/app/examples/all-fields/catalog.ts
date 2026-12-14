import type { Form } from '@letar/forms'
import { getFieldMeta } from '@letar/forms-core/schema'
import { z } from 'zod/v4'

export const fieldGroups = {
  'text-fields': 'Text Fields',
  'number-fields': 'Number Fields',
  'selection-fields': 'Selection Fields',
  'boolean-multi-select': 'Boolean & Multi-Select',
  'date-time': 'Date & Time',
  'auto-field': 'Auto Field',
  specialized: 'Specialized',
} as const

// --- Опции для полей выбора ---

export const frameworkOptions = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular' },
  { value: 'svelte', label: 'Svelte' },
]

export const searchOptions = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular' },
  { value: 'svelte', label: 'Svelte' },
  { value: 'solid', label: 'SolidJS' },
  { value: 'qwik', label: 'Qwik' },
]

export const planOptions = [
  { value: 'free', label: 'Free' },
  { value: 'pro', label: 'Pro' },
  { value: 'enterprise', label: 'Enterprise' },
]

export const tierOptions = [
  { value: 'starter', label: 'Starter', description: '$0/mo' },
  { value: 'growth', label: 'Growth', description: '$29/mo' },
  { value: 'scale', label: 'Scale', description: '$99/mo' },
]

export const sizeOptions = [
  { value: 'sm', label: 'Small' },
  { value: 'md', label: 'Medium' },
  { value: 'lg', label: 'Large' },
]

export const featureOptions = [
  { value: 'ts', label: 'TypeScript', description: 'Type safety' },
  { value: 'lint', label: 'Linting', description: 'Code quality' },
  { value: 'test', label: 'Testing', description: 'Unit & E2E' },
]

export const listboxOptions = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular' },
]

export const citySuggestions = ['Moscow', 'Saint Petersburg', 'Kazan', 'Novosibirsk', 'Yekaterinburg']

export const nativeSelectOptions = [
  { title: 'Draft', value: 'draft' },
  { title: 'Published', value: 'published' },
  { title: 'Archived', value: 'archived' },
]

// --- Zod-схема со всеми полями ---

export const Schema = z.object({
  // === Текстовые (8) ===
  name: z.string().meta({ ui: { title: 'String', placeholder: 'Single-line text' } }),
  bio: z.string().meta({ ui: { title: 'Textarea', placeholder: 'Multi-line text...' } }),
  password: z.string().meta({ ui: { title: 'Password' } }),
  securePassword: z
    .string()
    .min(8)
    .meta({ ui: { title: 'PasswordStrength' } }),
  nickname: z.string().meta({ ui: { title: 'Editable (click to edit)' } }),
  passport: z.string().meta({ ui: { title: 'MaskedInput (passport)' } }),
  content: z.string().meta({ ui: { title: 'RichText (WYSIWYG)' } }),
  slug: z.string().meta({ ui: { title: 'Slug (mirrors "String" above)' } }),

  // === Числовые (8) ===
  quantity: z.number().meta({ ui: { title: 'Number' } }),
  itemCount: z
    .number()
    .min(0)
    .max(999)
    .meta({ ui: { title: 'NumberInput (with spinner)' } }),
  volume: z
    .number()
    .min(0)
    .max(100)
    .meta({ ui: { title: 'Slider (0-100)' } }),
  price: z.number().meta({ ui: { title: 'Currency (RUB)' } }),
  priceKopecks: z.number().int().meta({ ui: { title: 'Currency, minorUnitScale=100 (kopecks to rubles)' } }),
  discount: z
    .number()
    .min(0)
    .max(100)
    .meta({ ui: { title: 'Percentage' } }),
  annualRateBps: z
    .number()
    .int()
    .min(0)
    .meta({ ui: { title: 'Percentage, minorUnitScale=100 (basis points to percent)' } }),
  rating: z
    .number()
    .min(1)
    .max(5)
    .meta({ ui: { title: 'Rating (1-5)' } }),

  // === Выбор (10) ===
  framework: z.string().meta({ ui: { title: 'Select' } }),
  status: z.string().meta({ ui: { title: 'NativeSelect' } }),
  search: z.string().meta({ ui: { title: 'Combobox (searchable)' } }),
  cityAutocomplete: z.string().meta({ ui: { title: 'Autocomplete' } }),
  listboxChoice: z.string().meta({ ui: { title: 'Listbox' } }),
  plan: z.enum(['free', 'pro', 'enterprise']).meta({ ui: { title: 'RadioGroup' } }),
  tier: z.enum(['starter', 'growth', 'scale']).meta({ ui: { title: 'RadioCard' } }),
  size: z.enum(['sm', 'md', 'lg']).meta({ ui: { title: 'SegmentedGroup' } }),
  country: z.string().meta({ ui: { title: 'Country (parent of a dependent Select)' } }),
  cascadeCity: z.string().meta({ ui: { title: 'Select with dependsOn (city of the country)' } }),

  // === Булевы и мультивыбор (4) ===
  agree: z.boolean().meta({ ui: { title: 'Checkbox' } }),
  notifications: z.boolean().meta({ ui: { title: 'Switch' } }),
  features: z.array(z.string()).meta({ ui: { title: 'CheckboxCard (multi-select)' } }),
  tags: z.array(z.string()).meta({ ui: { title: 'Tags' } }),

  // === Дата и время (6) ===
  birthday: z.string().meta({ ui: { title: 'Date' } }),
  time: z.string().meta({ ui: { title: 'Time' } }),
  period: z
    .object({
      start: z.string(),
      end: z.string(),
    })
    .meta({ ui: { title: 'DateRange' } }),
  appointmentAt: z.string().meta({ ui: { title: 'DateTimePicker', description: 'Use your local time.' } }),
  workDuration: z.string().meta({ ui: { title: 'Duration (HH:MM)' } }),
  schedule: z.record(z.string(), z.any()).meta({ ui: { title: 'Schedule (weekly)' } }),

  // === Авто (1) ===
  autoField: z.string().meta({ ui: { title: 'Auto (auto-detected from schema)' } }),

  // === Специализированные (7) ===
  phone: z.string().meta({ ui: { title: 'Phone' } }),
  address: z.string().meta({ ui: { title: 'Address' } }),
  city: z.string().meta({ ui: { title: 'City' } }),
  pin: z.string().meta({ ui: { title: 'PIN Code' } }),
  otp: z.string().meta({ ui: { title: 'OTP Input' } }),
  color: z.string().meta({ ui: { title: 'Color' } }),
  files: z.any().meta({ ui: { title: 'FileUpload' } }),
})

// --- Опции для зависимого Select (dependsOn) ---

export const countryOptions = [
  { value: 'us', label: 'United States' },
  { value: 'ru', label: 'Russia' },
  { value: 'de', label: 'Germany' },
]

export const cityByCountry: Record<string, Array<{ value: string; label: string }>> = {
  us: [
    { value: 'nyc', label: 'New York' },
    { value: 'la', label: 'Los Angeles' },
    { value: 'chi', label: 'Chicago' },
  ],
  ru: [
    { value: 'msk', label: 'Moscow' },
    { value: 'spb', label: 'Saint Petersburg' },
    { value: 'kzn', label: 'Kazan' },
  ],
  de: [
    { value: 'ber', label: 'Berlin' },
    { value: 'muc', label: 'Munich' },
    { value: 'ham', label: 'Hamburg' },
  ],
}

export type FieldName = keyof z.infer<typeof Schema>
export type FieldGroup = keyof typeof fieldGroups

export const fieldsByGroup = {
  'text-fields': {
    name: 'String',
    bio: 'Textarea',
    password: 'Password',
    securePassword: 'PasswordStrength',
    nickname: 'Editable',
    passport: 'MaskedInput',
    content: 'RichText',
    slug: 'Slug',
  },
  'number-fields': {
    quantity: 'Number',
    itemCount: 'NumberInput',
    volume: 'Slider',
    price: 'Currency',
    priceKopecks: 'Currency',
    discount: 'Percentage',
    annualRateBps: 'Percentage',
    rating: 'Rating',
  },
  'selection-fields': {
    framework: 'Select',
    status: 'NativeSelect',
    search: 'Combobox',
    cityAutocomplete: 'Autocomplete',
    listboxChoice: 'Listbox',
    plan: 'RadioGroup',
    tier: 'RadioCard',
    size: 'SegmentedGroup',
    country: 'Select',
    cascadeCity: 'Select',
  },
  'boolean-multi-select': { agree: 'Checkbox', notifications: 'Switch', features: 'CheckboxCard', tags: 'Tags' },
  'date-time': {
    birthday: 'Date',
    time: 'Time',
    period: 'DateRange',
    appointmentAt: 'DateTimePicker',
    workDuration: 'Duration',
    schedule: 'Schedule',
  },
  'auto-field': { autoField: 'Auto' },
  specialized: {
    phone: 'Phone',
    address: 'Address',
    city: 'City',
    pin: 'PinInput',
    otp: 'OTPInput',
    color: 'ColorPicker',
    files: 'FileUpload',
  },
} satisfies Record<FieldGroup, Partial<Record<FieldName, keyof typeof Form.Field | 'RichText'>>>

const redactedFields = new Set<string>(
  [
    'password',
    'securePassword',
    'passport',
    'pin',
    'otp',
    'files',
    'phone',
    'address',
  ] satisfies FieldName[],
)
export const catalogFields = Object.values(fieldsByGroup).flatMap(Object.keys)

export function previewValues(values: Record<string, unknown>, fields: readonly string[]) {
  return JSON.stringify(
    Object.fromEntries(fields.map((field) => [field, redactedFields.has(field) ? '[hidden]' : values[field]])),
    null,
    2,
  )
}

export const fieldIndex = Object.entries(fieldsByGroup).flatMap(([group, fields]) =>
  Object.entries(fields).map(([field, api]) => ({
    id: `field-${field}`,
    label: getFieldMeta(Schema, field).ui?.title ?? api,
    api,
    group: fieldGroups[group as FieldGroup],
  }))
)

export function createInitialValues(): z.input<typeof Schema> {
  return {
    // Текстовые
    name: '',
    bio: '',
    password: '',
    securePassword: '',
    nickname: 'Click to edit',
    passport: '',
    content: '',
    slug: '',
    // Числовые
    quantity: 1,
    itemCount: 5,
    volume: 50,
    price: 0,
    priceKopecks: 15000,
    discount: 10,
    annualRateBps: 1350,
    rating: 3,
    // Выбор
    framework: '',
    status: '',
    search: '',
    cityAutocomplete: '',
    listboxChoice: '',
    plan: 'free',
    tier: 'starter',
    size: 'md',
    country: '',
    cascadeCity: '',
    // Булевы / мультивыбор
    agree: false,
    notifications: true,
    features: [],
    tags: [],
    // Дата / время
    birthday: '',
    time: '',
    period: { start: '', end: '' },
    appointmentAt: '',
    workDuration: '',
    schedule: {},
    // Авто
    autoField: '',
    // Специализированные
    phone: '',
    address: '',
    city: '',
    pin: '',
    otp: '',
    color: '#059669',
    files: null,
  }
}
