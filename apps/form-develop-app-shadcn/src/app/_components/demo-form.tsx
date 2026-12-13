'use client'

import { createForm, type FormProps } from '@letar/forms-shadcn'
import type { ReactElement } from 'react'

export const DemoAppForm = createForm()

export function DemoForm<TData extends object>(
  { defaultValues, ...props }: Omit<FormProps<TData>, 'initialValue'> & { defaultValues: TData },
): ReactElement {
  return <DemoAppForm initialValue={defaultValues} className="space-y-6" {...props} />
}
