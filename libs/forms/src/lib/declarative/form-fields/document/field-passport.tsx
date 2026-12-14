'use client'

import { LuBookOpen } from 'react-icons/lu'
import { createLocalizedDocumentField } from './document-field-base'

/** Form.Document.Passport — поле паспорта (XX XX XXXXXX) */
export const FieldPassport = createLocalizedDocumentField({
  displayName: 'FieldPassport',
  mask: '99 99 999999',
  placeholder: '45 06 123456',
  icon: LuBookOpen,
  validateKey: (value) => {
    const digits = value.replace(/\D/g, '')
    if (!digits) {
      return undefined
    }
    if (digits.length !== 10) {
      return 'passportLength'
    }
    return undefined
  },
})
