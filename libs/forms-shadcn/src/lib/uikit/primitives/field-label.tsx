'use client'

import type { UIKitFieldLabelProps } from '@letar/forms-core/uikit'
import * as LabelPrimitive from '@radix-ui/react-label'
import { type ReactNode, useContext } from 'react'
import { FieldControlId } from '../control-id'

export function FieldLabel({ label, required, tooltip }: UIKitFieldLabelProps<ReactNode>) {
  const htmlFor = useContext(FieldControlId)
  if (!label) { return null }
  return (
    <LabelPrimitive.Root
      htmlFor={htmlFor}
      data-slot="field-label"
      className="flex items-center gap-1 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50"
    >
      {label}
      {required && <span className="text-destructive" aria-hidden={htmlFor ? true : undefined}>*</span>}
      {tooltip && (
        <span className="text-muted-foreground cursor-help text-xs" title={tooltip.description}>
          (?)
        </span>
      )}
    </LabelPrimitive.Root>
  )
}
