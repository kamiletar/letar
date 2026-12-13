import { createEditIntentField } from '@letar/forms-vue/core'
import { FieldWrapper } from '../uikit/primitives'

export const FieldEditIntent = createEditIntentField(
  ({ label, required, hasError, errorMessage }, children) =>
    FieldWrapper({ label, required, hasError, errorMessage, children }),
  {
    view: 'flex items-center gap-3',
    edit: 'flex flex-col items-start gap-2',
    mask: 'font-mono text-muted-foreground',
    action: 'rounded-md border px-3 py-1 text-sm disabled:opacity-50',
  },
)
