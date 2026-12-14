'use client'

import { validateKpp } from '@letar/forms-core/validators/ru'
import { LuFileText } from 'react-icons/lu'
import { createLocalizedDocumentField } from './document-field-base'

/** Form.Document.KPP — поле ввода КПП (9 символов) */
export const FieldKPP = createLocalizedDocumentField({
  displayName: 'FieldKPP',
  mask: '*********', // 9 символов (цифры или буквы)
  placeholder: '770701001',
  icon: LuFileText,
  validateKey: (value) => {
    const clean = value.replace(/[\s-]/g, '').toUpperCase()
    if (!clean) {
      return undefined
    }
    if (clean.length !== 9) {
      return 'kppLength'
    }
    return validateKpp(clean) ? undefined : 'kppFormat'
  },
})
