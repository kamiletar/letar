'use client'

import { Field, Input } from '@chakra-ui/react'
import { normalizePlateNumber, validatePlateNumber } from '@letar/forms-core/validators/ru'
import { useLayoutEffect, useRef, useState } from 'react'
import type { BaseFieldProps } from '../../types'
import { createField, FieldError, FieldLabel } from '../base'
import { useDocumentError } from './document-error-strings'

function formatPlateNumber(value: string): string {
  return [value.slice(0, 1), value.slice(1, 4), value.slice(4, 6), value.slice(6)].filter(Boolean).join(' ')
}

function findCaret(displayed: string, charactersBeforeCaret: number): number {
  if (charactersBeforeCaret === 0) { return 0 }
  let characters = 0
  for (let index = 0; index < displayed.length; index += 1) {
    if (displayed[index] !== ' ') { characters += 1 }
    if (characters === charactersBeforeCaret) { return index + 1 }
  }
  return displayed.length
}

function usePlateNumberState() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [caret, setCaret] = useState<{ value: string; position: number }>()
  const formatError = useDocumentError('plateNumberFormat') ?? 'Введите номер в формате А123ВС77'

  useLayoutEffect(() => {
    const input = inputRef.current
    if (caret && input?.value === caret.value && input.ownerDocument.activeElement === input) {
      input.setSelectionRange(caret.position, caret.position)
    }
  }, [caret])

  return { inputRef, setCaret, formatError }
}

/** Форматирует номер для показа и сохраняет нормализованный черновик, включая ошибочные символы. */
export const PlateNumber = createField<BaseFieldProps, string, ReturnType<typeof usePlateNumberState>>({
  displayName: 'PlateNumber',
  useFieldState: usePlateNumberState,
  render: ({ field, fullPath, resolved, hasError, errorMessage, fieldState }) => {
    const value = normalizePlateNumber(field.state.value ?? '')
    const invalidDraft = value.length > 0 && !validatePlateNumber(value)
    const invalid = hasError || invalidDraft

    return (
      <Field.Root
        invalid={invalid}
        required={resolved.required}
        disabled={resolved.disabled}
        readOnly={resolved.readOnly}
      >
        <FieldLabel label={resolved.label} tooltip={resolved.tooltip} required={resolved.required} />
        <Input
          ref={fieldState.inputRef}
          value={formatPlateNumber(value)}
          onChange={(event) => {
            const input = event.currentTarget
            const nextValue = normalizePlateNumber(input.value)
            const preceding = normalizePlateNumber(input.value.slice(0, input.selectionStart ?? input.value.length))
            const displayed = formatPlateNumber(nextValue)
            if (input.value !== displayed) {
              fieldState.setCaret({ value: displayed, position: findCaret(displayed, preceding.length) })
            }
            field.handleChange(nextValue)
          }}
          onBlur={field.handleBlur}
          placeholder={resolved.placeholder ?? 'А 123 ВС 77'}
          autoCapitalize="characters"
          spellCheck={false}
          data-field-name={fullPath}
        />
        <FieldError
          hasError={invalid}
          errorMessage={hasError ? errorMessage : fieldState.formatError}
          helperText={resolved.helperText}
        />
      </Field.Root>
    )
  },
})
