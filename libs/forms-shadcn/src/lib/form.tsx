'use client'

import type { AddressProvider } from '@letar/forms-core/address'
import {
  DeclarativeFormContext,
  useCreateDependentsRegistry,
  useCreatePendingRegistry,
  useDeclarativeForm,
  useFormPendingSnapshot,
  useFormPendingSubmit,
} from '@letar/forms-react'
import { cn } from '@letar/tailwind-utils'
import { useForm, useStore } from '@tanstack/react-form'
import type { ComponentPropsWithRef, ComponentType, ReactElement, ReactNode } from 'react'
import type { ZodType } from 'zod/v4'
import { formFields } from './form-fields'
import { FormSteps } from './steps'

export interface FormProps<TData extends object> {
  initialValue: TData
  onSubmit?: (value: TData) => void | Promise<void>
  /** Схема для проверки при отправке и метаданных полей. */
  schema?: ZodType<unknown, TData>
  addressProvider?: AddressProvider
  disabled?: boolean
  readOnly?: boolean
  className?: string
  id?: string
  children?: ReactNode
}

export type FormSubmitButtonProps = Omit<ComponentPropsWithRef<'button'>, 'type'>

function SubmitButton({ className, disabled, ...props }: FormSubmitButtonProps): ReactElement {
  const context = useDeclarativeForm()
  const isSubmitting = useStore(context.form.store, (state: { isSubmitting: boolean }) => state.isSubmitting)
  const { submitQueued } = useFormPendingSnapshot()
  return (
    <button
      {...props}
      type="submit"
      disabled={disabled || context.disabled || context.readOnly || isSubmitting || submitQueued}
      aria-busy={isSubmitting || submitQueued || undefined}
      className={cn(
        'bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-4 py-2 text-sm font-medium',
        'focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
    />
  )
}

type ExtraFields = Record<string, ComponentType<never>>

export interface CreateFormOptions<TFields extends ExtraFields> {
  extraFields?: TFields
  addressProvider?: AddressProvider
}

export function createForm<const TFields extends ExtraFields = Record<never, never>>(
  { extraFields = {} as TFields, addressProvider: defaultAddressProvider }: CreateFormOptions<TFields> = {},
) {
  function FormRoot<TData extends object>({
    initialValue,
    onSubmit,
    schema,
    addressProvider = defaultAddressProvider,
    disabled,
    readOnly,
    children,
    ...formProps
  }: FormProps<TData>): ReactElement {
    const dependents = useCreateDependentsRegistry()
    const pending = useCreatePendingRegistry()
    const form = useForm({
      defaultValues: initialValue,
      validators: schema ? { onSubmit: schema } : undefined,
      listeners: {
        onChange: ({ fieldApi }) => dependents.handleFieldChange(fieldApi.name, fieldApi.state.value),
      },
      onSubmit: ({ value }) => onSubmit?.(value),
    })
    const submit = useFormPendingSubmit(pending, form)

    return (
      <DeclarativeFormContext.Provider
        value={{ form, schema, pending, dependents, submit, addressProvider, disabled, readOnly }}
      >
        <form
          {...formProps}
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            if (!disabled && !readOnly && !form.state.isSubmitting) {
              void submit()
            }
          }}
        >
          {children}
        </form>
      </DeclarativeFormContext.Provider>
    )
  }

  return Object.assign(FormRoot, {
    Field: { ...formFields, ...extraFields } as Omit<typeof formFields, keyof TFields> & TFields,
    Button: { Submit: SubmitButton },
    Steps: FormSteps,
  })
}

export const Form = createForm()
