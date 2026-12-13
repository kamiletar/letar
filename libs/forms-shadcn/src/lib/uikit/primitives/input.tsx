'use client'

import type { UIKitInputProps } from '@letar/forms-core/uikit'
import { cn } from '@letar/tailwind-utils'
import { NATIVE_INPUT_CLASS } from '@letar/tailwind-utils'
import type { AriaAttributes } from 'react'

export function Input({
  id,
  value,
  onChange,
  onBlur,
  type,
  inputMode,
  placeholder,
  maxLength,
  minLength,
  pattern,
  autoComplete,
  disabled,
  readOnly,
  ...rest
}: UIKitInputProps & Pick<AriaAttributes, 'aria-invalid' | 'aria-required'> & { id?: string }) {
  return (
    <input
      id={id}
      aria-invalid={rest['aria-invalid']}
      aria-required={rest['aria-required']}
      data-slot="input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      type={type}
      inputMode={inputMode as React.HTMLAttributes<HTMLInputElement>['inputMode']}
      placeholder={placeholder}
      maxLength={maxLength}
      minLength={minLength}
      pattern={pattern}
      autoComplete={autoComplete}
      disabled={disabled}
      readOnly={readOnly}
      data-field-name={rest['data-field-name']}
      className={cn(NATIVE_INPUT_CLASS, 'aria-invalid:border-destructive aria-invalid:ring-destructive/20')}
    />
  )
}
