'use client'

import { validateSnils } from '@letar/forms-core/validators/ru'
import { LuShield } from 'react-icons/lu'
import { createLocalizedDocumentField } from './document-field-base'

/** Form.Document.SNILS — поле СНИЛС (XXX-XXX-XXX YY) */
export const FieldSNILS = createLocalizedDocumentField({
  displayName: 'FieldSNILS',
  mask: '999-999-999 99',
  placeholder: '123-456-789 00',
  icon: LuShield,
  validateKey: (value) => {
    const digits = value.replace(/\D/g, '')
    if (!digits) {
      return undefined
    }
    if (digits.length !== 11) {
      return 'snilsLength'
    }
    return validateSnils(digits) ? undefined : 'snilsChecksum'
  },
})
