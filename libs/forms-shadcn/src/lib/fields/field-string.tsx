'use client'

import { type ReactElement, useId } from 'react'
import { LabeledFieldWrapper } from '../uikit/labeled-field-wrapper'
import { createField } from '../uikit/primitives'
import { Input } from '../uikit/primitives/input'
import type { StringFieldProps } from './types'

/** Автоматический inputMode по типу поля (для мобильных клавиатур). */
function getInputModeFromType(type: string): StringFieldProps['inputMode'] {
  switch (type) {
    case 'email':
      return 'email'
    case 'tel':
      return 'tel'
    case 'url':
      return 'url'
    default:
      return 'text'
  }
}

/**
 * Form.Field.String — shadcn-скин.
 *
 * Первое из 3 полей Шага 5 (Фаза 7.3) — та же проверка архитектуры, что уже прошла Chakra:
 * поле собрано на `UIKit`-контракте из `forms-core` через `createFieldPrimitives`
 * (`@letar/forms-react`), без единой строчки, специфичной для сборки формы.
 */
export const FieldString = createField<StringFieldProps, string, { controlId: string }>({
  displayName: 'FieldString',
  useFieldState: () => ({ controlId: useId() }),
  render: (
    { field, fullPath, resolved, hasError, errorMessage, isValidating, componentProps, fieldState },
  ): ReactElement => {
    const type = componentProps.type ?? 'text'
    const inputMode = componentProps.inputMode ?? getInputModeFromType(type)

    return (
      <LabeledFieldWrapper
        controlId={fieldState.controlId}
        resolved={resolved}
        hasError={hasError}
        errorMessage={errorMessage}
        fullPath={fullPath}
        isValidating={isValidating}
      >
        <Input
          id={fieldState.controlId}
          aria-invalid={hasError || undefined}
          aria-required={resolved.required || undefined}
          type={type}
          inputMode={inputMode}
          value={(field.state.value as string) ?? ''}
          onChange={(value) => field.handleChange(value)}
          onBlur={field.handleBlur}
          placeholder={resolved.placeholder}
          maxLength={componentProps.maxLength}
          minLength={componentProps.minLength}
          pattern={componentProps.pattern}
          autoComplete={componentProps.autoComplete}
          disabled={resolved.disabled}
          readOnly={resolved.readOnly}
          data-field-name={fullPath}
        />
      </LabeledFieldWrapper>
    )
  },
})
