'use client'

import { Field, Group, Input, Text } from '@chakra-ui/react'
import {
  countPhoneMaskDigits,
  formatPhoneNumber,
  normalizePhoneDigits,
  PHONE_MASKS,
  stripPhoneNumber,
} from '@letar/forms-core/phone'
import { type ChangeEvent, type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import type { PhoneCountry, PhoneFieldProps } from '../../types'
import { createField, FieldError, FieldLabel } from '../base'

/**
 * Country flags
 */
const COUNTRY_FLAGS: Record<PhoneCountry, string> = {
  RU: '🇷🇺',
  US: '🇺🇸',
  UK: '🇬🇧',
  DE: '🇩🇪',
  FR: '🇫🇷',
  IT: '🇮🇹',
  ES: '🇪🇸',
  CN: '🇨🇳',
  JP: '🇯🇵',
  KR: '🇰🇷',
  BY: '🇧🇾',
  KZ: '🇰🇿',
  UA: '🇺🇦',
}

interface PhoneInputProps {
  value: string
  mask: string
  autoUnmask: boolean
  placeholder: string
  fieldName: string
  onChange: (value: string) => void
  onBlur: () => void
}

function PhoneInput({ value, mask, autoUnmask, placeholder, fieldName, onChange, onBlur }: PhoneInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [caret, setCaret] = useState<{ value: string; position: number }>()

  useLayoutEffect(() => {
    const input = inputRef.current
    if (caret && input?.value === caret.value && input.ownerDocument.activeElement === input) {
      input.setSelectionRange(caret.position, caret.position)
    }
  }, [caret])

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value: draft, selectionStart } = event.currentTarget
    const digits = stripPhoneNumber(draft)
    const formatted = formatPhoneNumber(digits, mask)
    const formattedDigits = stripPhoneNumber(formatted)

    if (selectionStart !== null && selectionStart < draft.length && draft !== formatted) {
      // Привязываем позицию к цифрам. Нормализация всей строки может снять код страны
      // и trunk-префикс, даже если перед кареткой ещё недостаточно цифр для их распознавания.
      const nationalDigits = normalizePhoneDigits(digits, mask).length
      const removedPrefix = digits.length - nationalDigits
      const formattedPrefix = formattedDigits.length - Math.min(nationalDigits, countPhoneMaskDigits(mask))
      const digitsBeforeCaret = stripPhoneNumber(draft.slice(0, selectionStart)).length
      const digitIndex = Math.max(0, digitsBeforeCaret - removedPrefix + formattedPrefix)
      const previousDigit = Array.from(formatted.matchAll(/\d/g))[digitIndex - 1]
      const position = previousDigit ? previousDigit.index + 1 : digitIndex === 0 ? 0 : formatted.length
      setCaret({ value: formatted, position })
    }

    onChange(autoUnmask ? formattedDigits : formatted)
  }

  return (
    <Input
      ref={inputRef}
      value={formatPhoneNumber(stripPhoneNumber(value), mask)}
      onChange={handleChange}
      onBlur={onBlur}
      placeholder={placeholder}
      data-field-name={fieldName}
      type="tel"
      inputMode="tel"
      autoComplete="tel"
    />
  )
}

/**
 * Form.Field.Phone - Phone input with country mask
 *
 * Форматирование маски — чистый JS на каждый `onChange` (без сторонних
 * DOM-мутирующих mask-библиотек, см. `@letar/forms-core/phone`). Раньше использовался
 * `use-mask-input` (imask), который мутирует DOM в обход React и конфликтует
 * с controlled `value` при быстром посимвольном вводе в WebKit.
 *
 * Renders phone field with automatic mask based on country.
 *
 * @example Russian phone (by default)
 * ```tsx
 * <Form.Field.Phone name="phone" label="Phone" />
 * ```
 *
 * @example US phone with flag
 * ```tsx
 * <Form.Field.Phone name="phone" country="US" showFlag />
 * ```
 *
 * @example Return value without mask
 * ```tsx
 * <Form.Field.Phone name="phone" autoUnmask />
 * ```
 */
export const FieldPhone = createField<PhoneFieldProps, string>({
  displayName: 'FieldPhone',

  render: ({ field, fullPath, resolved, hasError, errorMessage, componentProps }): ReactElement => {
    const { country = 'RU', showFlag = false, autoUnmask = false } = componentProps
    const flag = COUNTRY_FLAGS[country]
    const mask = PHONE_MASKS[country]

    const resolvedPlaceholder = resolved.placeholder ?? mask.replace(/9/g, '_')

    return (
      <Field.Root
        invalid={hasError}
        required={resolved.required}
        disabled={resolved.disabled}
        readOnly={resolved.readOnly}
      >
        <FieldLabel label={resolved.label} tooltip={resolved.tooltip} required={resolved.required} />
        <Group attached>
          {showFlag && (
            <Text px={3} display="flex" alignItems="center" bg="bg.muted" borderWidth="1px" borderRightWidth="0">
              {flag}
            </Text>
          )}
          <PhoneInput
            value={field.state.value ?? ''}
            mask={mask}
            autoUnmask={autoUnmask}
            onChange={field.handleChange}
            onBlur={field.handleBlur}
            placeholder={resolvedPlaceholder}
            fieldName={fullPath}
          />
        </Group>
        <FieldError hasError={hasError} errorMessage={errorMessage} helperText={resolved.helperText} />
      </Field.Root>
    )
  },
})
