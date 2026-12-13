import { createEditIntentField } from '../core/create-edit-intent-field'
import { fieldWrapper } from './field-utils'

export const FieldEditIntent = createEditIntentField(fieldWrapper, {
  view: 'letar-field__edit-intent-view',
  edit: 'letar-field__edit-intent-edit',
  mask: 'letar-field__edit-intent-mask',
  action: 'letar-field__edit-intent-action',
})
