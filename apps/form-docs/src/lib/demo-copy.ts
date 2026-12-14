export type DemoLocale = 'en' | 'ru'

export function getDemoLocale(value: string | null | undefined): DemoLocale {
  return value === 'ru' ? 'ru' : 'en'
}

export const demoCopy = {
  en: {
    submit: 'Submit',
    submitted: 'Submitted:',
    values: 'Form values',
    frameTitle: 'Interactive demo',
  },
  ru: {
    submit: 'Отправить',
    submitted: 'Отправленные данные',
    values: 'Значения формы',
    frameTitle: 'Интерактивный пример',
  },
} as const

const demoNames: Record<string, Record<DemoLocale, string>> = {
  'auto-fields': { en: 'Generated fields', ru: 'Автоматические поля' },
  basic: { en: 'Basic form', ru: 'Базовая форма' },
  conditional: { en: 'Conditional fields', ru: 'Условные поля' },
  date: { en: 'Date fields', ru: 'Поля даты' },
  'field-watchers': { en: 'Watching fields', ru: 'Наблюдение за полями' },
  'fields-all': { en: 'Field gallery', ru: 'Каталог полей' },
  groups: { en: 'Field groups', ru: 'Группы полей' },
  i18n: { en: 'Form localization', ru: 'Локализация формы' },
  'multi-step': { en: 'Multi-step form', ru: 'Многошаговая форма' },
  number: { en: 'Number fields', ru: 'Числовые поля' },
  offline: { en: 'Offline form', ru: 'Офлайн-форма' },
  select: { en: 'Selection fields', ru: 'Поля выбора' },
  specialized: { en: 'Specialized fields', ru: 'Специализированные поля' },
  string: { en: 'Text fields', ru: 'Текстовые поля' },
  validation: { en: 'Form validation', ru: 'Валидация формы' },
}

export function getDemoFrameTitle(demo: string, locale: DemoLocale): string {
  const name = demoNames[demo]?.[locale]
  return name ? `${demoCopy[locale].frameTitle} · ${name}` : demoCopy[locale].frameTitle
}
