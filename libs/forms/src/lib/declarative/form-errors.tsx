'use client'

import { Alert, Box, Button, List, Text } from '@chakra-ui/react'
import { resolveStaticFormText } from '@letar/forms-core/i18n'
import { getFieldMeta } from '@letar/forms-core/schema'
import { useFormI18n } from '@letar/forms-react'
import { type ReactElement, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { useDeclarativeForm } from './form-context'

/** Открывает панель и фокусирует нужный контрол. Возвращает false, если контрол недоступен. */
export type FormErrorFieldNavigation = (signal: AbortSignal) => boolean | Promise<boolean>

export interface FormErrorsProps {
  /** Section title ошибок */
  title?: ReactNode
  /** Show errors before first submit attempt (by default false) */
  showBeforeSubmit?: boolean
  /**
   * Получает путь ошибки и возвращает действие для известной цели. Для строк массива замыкайте
   * стабильный ключ записи, чтобы при перестановке или удалении индексы не указали на другую строку.
   */
  resolveFieldNavigation?: (fieldPath: string) => FormErrorFieldNavigation | undefined
}

const BUILTIN_ERRORS_TEXT = {
  title: { en: 'Please fix the following errors:', ru: 'Пожалуйста, исправьте следующие ошибки:' },
  goToField: { en: 'Go to field', ru: 'Перейти к полю' },
  fieldUnavailable: { en: 'The field is no longer available', ru: 'Поле больше недоступно' },
}

interface ZodIssue {
  message: string
  code?: string
  path?: string[]
  expected?: string
}

type FieldErrors = Record<string, ZodIssue[]>

interface FormErrorSummaryEntry {
  message: string
  fieldPath?: string
}

/**
 * Резолвит подпись поля из Zod-схемы (`.meta({ ui: { title } })`) по пути ошибки — та же
 * `getFieldMeta`, что уже используют колонки таблиц (`table-columns.ts`). Без схемы в контексте
 * (`<Form>` без `schema`-пропа) или без `ui.title` у конкретного поля подписи не будет —
 * `extractAllErrors` в этом случае показывает только текст ошибки, без технического ключа поля.
 */
function resolveFieldLabel(schema: unknown, fieldPath: string): string | undefined {
  if (!schema) {
    return undefined
  }
  return getFieldMeta(schema, fieldPath).ui?.title
}

/**
 * Extracts all error messages from TanStack Form + Zod structure
 * Format: { "field.path": [{ message: "...", code: "...", path: [...] }] }
 */
function extractAllErrors(errors: unknown[], schema: unknown): FormErrorSummaryEntry[] {
  const messages: FormErrorSummaryEntry[] = []

  for (const error of errors) {
    if (!error) {
      continue
    }

    if (typeof error === 'string') {
      const trimmed = error.trim()
      if (trimmed) {
        messages.push({ message: trimmed })
      }
      continue
    }

    if (typeof error === 'object') {
      // Process field errors object: { "field.path": [{ message: "..." }] }
      const fieldErrors = error as FieldErrors
      for (const [fieldPath, issues] of Object.entries(fieldErrors)) {
        if (Array.isArray(issues)) {
          for (const issue of issues) {
            if (issue?.message) {
              const label = resolveFieldLabel(schema, fieldPath)
              messages.push({
                message: label ? `${label}: ${issue.message}` : issue.message,
                fieldPath: fieldPath || undefined,
              })
            }
          }
        }
      }
    }
  }

  return messages
}

function FormErrorSummary({
  title,
  entries,
  serverErrorMessage,
  resolveFieldNavigation,
  navigateLabel,
  unavailableLabel,
}: {
  title: ReactNode
  entries: FormErrorSummaryEntry[]
  serverErrorMessage: string | null
  resolveFieldNavigation: FormErrorsProps['resolveFieldNavigation']
  navigateLabel: string
  unavailableLabel: string
}): ReactElement {
  const summaryRef = useRef<HTMLDivElement>(null)
  const headingId = useId()
  const request = useRef<AbortController | null>(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => () => request.current?.abort(), [])

  const navigate = async (target: FormErrorFieldNavigation, trigger: HTMLButtonElement) => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setUnavailable(false)
    let succeeded = false
    try {
      succeeded = await target(controller.signal)
    } catch {
      /* Обработчик приложения также может сообщить об исчезновении цели исключением. */
    }
    if (controller.signal.aborted || succeeded) { return }
    setUnavailable(true)
    const summary = summaryRef.current
    if (summary && !summary.contains(document.activeElement)) {
      const fallback = trigger.isConnected ? trigger : summary
      fallback.focus()
    }
  }

  return (
    <Alert.Root
      ref={summaryRef}
      role={resolveFieldNavigation ? 'region' : undefined}
      aria-labelledby={resolveFieldNavigation ? headingId : undefined}
      tabIndex={resolveFieldNavigation ? -1 : undefined}
      status="error"
    >
      <Alert.Indicator />
      <Box>
        <Alert.Title id={resolveFieldNavigation ? headingId : undefined}>{title}</Alert.Title>
        <Alert.Description>
          <List.Root>
            {serverErrorMessage && (
              <List.Item>
                <Text fontWeight="bold">{serverErrorMessage}</Text>
              </List.Item>
            )}
            {entries.map(({ message, fieldPath }, index) => {
              const target = fieldPath ? resolveFieldNavigation?.(fieldPath) : undefined
              return (
                <List.Item key={`${fieldPath ?? ''}:${index}`}>
                  <Text>{message}</Text>
                  {target && (
                    <Button
                      type="button"
                      variant="plain"
                      size="sm"
                      onClick={(event) => {
                        void navigate(target, event.currentTarget)
                      }}
                    >
                      {navigateLabel}
                    </Button>
                  )}
                </List.Item>
              )
            })}
          </List.Root>
          {resolveFieldNavigation && <Text role="status">{unavailable ? unavailableLabel : ''}</Text>}
        </Alert.Description>
      </Box>
    </Alert.Root>
  )
}

/**
 * Form.Errors - Displays all form validation errors
 *
 * Shows summary of all validation errors across all fields.
 * Only renders when errors are present.
 *
 * @example
 * ```tsx
 * <Form initialValue={data} onSubmit={handleSubmit}>
 *   <Form.Field.String name="title" />
 *   <Form.Errors />
 *   <Form.Button.Submit />
 * </Form>
 * ```
 */
export function FormErrors(
  { title, showBeforeSubmit = false, resolveFieldNavigation }: FormErrorsProps,
): ReactElement | null {
  const { form, apiState, schema } = useDeclarativeForm()
  const i18n = useFormI18n()
  const localize = (key: keyof typeof BUILTIN_ERRORS_TEXT) =>
    resolveStaticFormText(
      i18n,
      `formErrors.${key}`,
      (locale) => locale.split('-')[0] === 'ru' ? BUILTIN_ERRORS_TEXT[key].ru : BUILTIN_ERRORS_TEXT[key].en,
    )
  const resolvedTitle = title ?? localize('title')

  // Extract server error message if available
  const serverError = apiState?.mutationError
  // Some libraries (e.g., ZenStack) add info to Error
  const errorInfo = serverError && 'info' in serverError ? (serverError as { info?: { message?: string } }).info : null
  const serverErrorMessage = serverError ? serverError.message || errorInfo?.message || 'Server error' : null

  return (
    <form.Subscribe
      selector={(state: { errors: unknown[]; submissionAttempts: number }) => ({
        errors: state.errors,
        submissionAttempts: state.submissionAttempts,
      })}
    >
      {({ errors, submissionAttempts }: { errors: unknown[]; submissionAttempts: number }) => {
        // Do not show validation errors before first submit attempt (unless specified otherwise)
        const showValidationErrors = showBeforeSubmit || submissionAttempts > 0
        const validErrors = showValidationErrors ? extractAllErrors(errors, schema) : []
        const hasErrors = validErrors.length > 0 || serverErrorMessage

        if (!hasErrors) {
          return null
        }

        return (
          <FormErrorSummary
            title={resolvedTitle}
            entries={validErrors}
            serverErrorMessage={serverErrorMessage}
            resolveFieldNavigation={resolveFieldNavigation}
            navigateLabel={localize('goToField')}
            unavailableLabel={localize('fieldUnavailable')}
          />
        )
      }}
    </form.Subscribe>
  )
}
