'use client'

import { validateBik } from '@letar/forms-core/validators/ru'
import { LuLandmark } from 'react-icons/lu'
import { createLocalizedDocumentField } from './document-field-base'

/** Form.Document.BIK — поле ввода БИК (9 цифр) */
export const FieldBIK = createLocalizedDocumentField({
  displayName: 'FieldBIK',
  mask: '999999999',
  placeholder: '044525225',
  icon: LuLandmark,
  validateKey: (value) => {
    const digits = value.replace(/\D/g, '')
    if (!digits) {
      return undefined
    }
    if (digits.length !== 9) {
      return 'bikLength'
    }
    return validateBik(digits) ? undefined : 'bikPrefix'
  },
})
