import { defineRouting } from 'next-intl/routing'

export const routing = defineRouting({
  // Поддерживаемые локали
  locales: ['ru', 'en'],

  // Локаль по умолчанию
  defaultLocale: 'ru',

  // Путь к локали по умолчанию без префикса
  localePrefix: 'as-needed',

  // Язык задают адрес и явный переход в меню. Заголовок браузера и старая cookie
  // не должны перенаправлять с русских ссылок на английские.
  localeDetection: false,
})

export type Locale = (typeof routing.locales)[number]
