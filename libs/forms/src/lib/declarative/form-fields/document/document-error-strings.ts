'use client'

import { resolveStaticFormText } from '@letar/forms-core/i18n'
import { useFormI18n } from '@letar/forms-react'

const documentErrors = {
  bankAccountLength: {
    en: 'The bank account number must contain 20 digits',
    ru: 'Расчётный счёт должен содержать 20 цифр',
  },
  corrAccountLength: {
    en: 'The correspondent account number must contain 20 digits',
    ru: 'Корр. счёт должен содержать 20 цифр',
  },
  corrAccountPrefix: {
    en: 'The correspondent account number must begin with "301"',
    ru: 'Корр. счёт должен начинаться с "301"',
  },
  bikLength: { en: 'BIK must contain 9 digits', ru: 'БИК должен содержать 9 цифр' },
  bikPrefix: { en: 'BIK must begin with "04"', ru: 'БИК должен начинаться с "04"' },
  birthCertificateFormat: {
    en: 'Use Roman numerals, two letters, and six digits (for example, II-МЮ № 123456)',
    ru: 'Формат: римская часть-две буквы № шесть цифр (например, II-МЮ № 123456)',
  },
  departmentCodeLength: {
    en: 'The issuing authority code must contain 6 digits',
    ru: 'Код подразделения должен содержать 6 цифр',
  },
  foreignPassportLength: {
    en: 'The international passport must contain 9 digits (series and number)',
    ru: 'Загранпаспорт должен содержать 9 цифр (серия + номер)',
  },
  innChecksum: { en: 'Invalid INN checksum', ru: 'Неверная контрольная сумма ИНН' },
  innLength: { en: 'INN must contain 10 or 12 digits', ru: 'ИНН должен содержать 10 или 12 цифр' },
  kppLength: { en: 'KPP must contain 9 characters', ru: 'КПП должен содержать 9 символов' },
  kppFormat: { en: 'Invalid KPP format', ru: 'Неверный формат КПП' },
  ogrnLength: { en: 'OGRN must contain 13 digits', ru: 'ОГРН должен содержать 13 цифр' },
  ogrnChecksum: { en: 'Invalid OGRN checksum', ru: 'Неверная контрольная сумма ОГРН' },
  passportLength: {
    en: 'Passport: 4-digit series followed by a 6-digit number',
    ru: 'Паспорт: серия (4 цифры) + номер (6 цифр)',
  },
  plateNumberFormat: {
    en: 'Enter a plate number in the format А123ВС77',
    ru: 'Введите номер в формате А123ВС77',
  },
  snilsLength: { en: 'SNILS must contain 11 digits', ru: 'СНИЛС должен содержать 11 цифр' },
  snilsChecksum: { en: 'Invalid SNILS checksum', ru: 'Неверная контрольная сумма СНИЛС' },
}

export type DocumentErrorKey = keyof typeof documentErrors

export function useDocumentError(key: DocumentErrorKey | undefined): string | undefined {
  const i18n = useFormI18n()
  if (!key) {
    return undefined
  }
  return resolveStaticFormText(i18n, `formDocument.${key}`, (locale) => {
    const lang = !i18n || locale.split('-')[0] === 'ru' ? 'ru' : 'en'
    return documentErrors[key][lang]
  })
}
