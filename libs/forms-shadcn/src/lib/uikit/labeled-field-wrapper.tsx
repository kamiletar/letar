'use client'

import type { ReactElement } from 'react'
import { FieldControlId } from './control-id'
import { FieldWrapper } from './primitives'

/** Связывает метку с нативным контролом с указанным id. */
export function LabeledFieldWrapper({
  controlId,
  ...props
}: Parameters<typeof FieldWrapper>[0] & { controlId: string }): ReactElement {
  return (
    <FieldControlId.Provider value={controlId}>
      <FieldWrapper {...props} />
    </FieldControlId.Provider>
  )
}
