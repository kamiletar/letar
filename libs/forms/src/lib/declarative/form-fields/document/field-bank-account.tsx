'use client'

import { LuLandmark } from 'react-icons/lu'
import { createLocalizedDocumentField } from './document-field-base'

/** Form.Document.BankAccount — поле расчётного счёта (20 цифр) */
export const FieldBankAccount = createLocalizedDocumentField({
  displayName: 'FieldBankAccount',
  mask: '99999999999999999999',
  placeholder: '40702810038000000001',
  icon: LuLandmark,
  validateKey: (value) => {
    const digits = value.replace(/\D/g, '')
    if (!digits) {
      return undefined
    }
    if (digits.length !== 20) {
      return 'bankAccountLength'
    }
    return undefined
  },
})

/** Form.Document.CorrAccount — поле корр. счёта (20 цифр, начинается с 301) */
export const FieldCorrAccount = createLocalizedDocumentField({
  displayName: 'FieldCorrAccount',
  mask: '99999999999999999999',
  placeholder: '30101810400000000225',
  icon: LuLandmark,
  validateKey: (value) => {
    const digits = value.replace(/\D/g, '')
    if (!digits) {
      return undefined
    }
    if (digits.length !== 20) {
      return 'corrAccountLength'
    }
    if (!digits.startsWith('301')) {
      return 'corrAccountPrefix'
    }
    return undefined
  },
})
