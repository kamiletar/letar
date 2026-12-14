'use client'

import { validateDepartmentCode } from '@letar/forms-core/validators/ru'
import { LuBadge } from 'react-icons/lu'
import { createLocalizedDocumentField } from './document-field-base'

/** Form.Document.DepartmentCode — код подразделения, выдавшего паспорт (999-999) */
export const FieldDepartmentCode = createLocalizedDocumentField({
  displayName: 'FieldDepartmentCode',
  mask: '999-999',
  placeholder: '770-001',
  icon: LuBadge,
  validateKey: (value) => {
    const digits = value.replace(/\D/g, '')
    if (!digits) {
      return undefined
    }
    return validateDepartmentCode(digits) ? undefined : 'departmentCodeLength'
  },
})
