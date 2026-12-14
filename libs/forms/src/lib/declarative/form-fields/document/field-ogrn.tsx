'use client'

import { validateOgrn } from '@letar/forms-core/validators/ru'
import { LuFileText } from 'react-icons/lu'
import { createLocalizedDocumentField } from './document-field-base'

/** Form.Document.OGRN — поле ввода ОГРН (13 цифр) */
export const FieldOGRN = createLocalizedDocumentField({
  displayName: 'FieldOGRN',
  mask: '9999999999999',
  placeholder: '1027700132195',
  icon: LuFileText,
  validateKey: (value) => {
    const digits = value.replace(/\D/g, '')
    if (!digits) {
      return undefined
    }
    if (digits.length !== 13) {
      return 'ogrnLength'
    }
    return validateOgrn(digits) ? undefined : 'ogrnChecksum'
  },
})
