'use client'

import { Field, HStack, Input, VisuallyHidden } from '@chakra-ui/react'
import { resolveStaticFormText } from '@letar/forms-core/i18n'
import { useFormI18n } from '@letar/forms-react'
import { useStore } from '@tanstack/react-form'
import { type ReactElement, useEffect, useId, useState } from 'react'
import type { DateTimePickerFieldProps } from '../../types'
import { createField, FieldError, FieldLabel } from '../base'

/**
 * Parses a datetime string into separate date and time parts
 */
function parseDateTime(value: string | undefined): { date: string; time: string } {
  if (!value) {
    return { date: '', time: '' }
  }

  // Handle ISO format: 2024-01-15T14:30:00
  const match = value.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?/)
  if (match) {
    return { date: match[1], time: match[2] || '' }
  }

  return { date: '', time: '' }
}

/**
 * Combines date and time into an ISO datetime string
 */
function combineDateTime(date: string, time: string): string {
  if (!date) {
    return ''
  }
  if (!time) {
    return date
  }
  return `${date}T${time}:00`
}

/**
 * Form.Field.DateTimePicker - Combined date and time picker
 *
 * Renders date and time fields that produce an ISO datetime string.
 *
 * @example Basic usage
 * ```tsx
 * <Form.Field.DateTimePicker name="appointmentAt" label="Appointment" />
 * ```
 *
 * @example With min/max constraints
 * ```tsx
 * <Form.Field.DateTimePicker
 *   name="eventAt"
 *   minDateTime={new Date()}
 *   maxDateTime="2025-12-31T23:59"
 * />
 * ```
 */
export const FieldDateTimePicker = createField<DateTimePickerFieldProps, string, {
  id: string
  pendingTime: string
  setPendingTime: (time: string) => void
  dateLabel: string
  timeLabel: string
}>({
  displayName: 'FieldDateTimePicker',

  useFieldState: (_props, _resolved, { form, fullPath }) => {
    const i18n = useFormI18n()
    const [pendingTime, setPendingTime] = useState('')
    // Черновик живёт только до появления даты, внешней замены или сброса метаданных поля.
    const editingTime = useStore(
      form.store,
      () => form.getFieldValue(fullPath) === undefined && form.getFieldMeta(fullPath)?.isDirty === true,
    )
    useEffect(() => {
      if (!editingTime) { setPendingTime('') }
    }, [editingTime])
    return {
      pendingTime: editingTime ? pendingTime : '',
      setPendingTime,
      id: useId(),
      dateLabel: resolveStaticFormText(
        i18n,
        'dateTimePicker.dateLabel',
        (locale) => locale.startsWith('ru') ? 'Дата' : 'Date',
      ),
      timeLabel: resolveStaticFormText(
        i18n,
        'dateTimePicker.timeLabel',
        (locale) => locale.startsWith('ru') ? 'Время' : 'Time',
      ),
    }
  },

  render: ({ field, fieldState, fullPath, resolved, hasError, errorMessage, componentProps }): ReactElement => {
    const { minDateTime, maxDateTime, timeStep = 15 } = componentProps
    const { id, dateLabel, timeLabel } = fieldState
    const dateId = `${id}-date`
    const timeId = `${id}-time`
    const fieldLabelId = `${id}-label`
    const dateLabelId = `${dateId}-label`
    const timeLabelId = `${timeId}-label`
    const labelPrefix = resolved.label ? `${fieldLabelId} ` : ''

    // Convert Date to string if needed
    const minDateTimeStr = minDateTime instanceof Date
      ? minDateTime.toISOString().slice(0, 16)
      : minDateTime?.slice(0, 16)
    const maxDateTimeStr = maxDateTime instanceof Date
      ? maxDateTime.toISOString().slice(0, 16)
      : maxDateTime?.slice(0, 16)

    const minDate = minDateTimeStr?.slice(0, 10)
    const maxDate = maxDateTimeStr?.slice(0, 10)

    const value = field.state.value as string | undefined
    const { date, time: storedTime } = parseDateTime(value)
    const time = date ? storedTime : fieldState.pendingTime

    const handleDateChange = (newDate: string) => {
      fieldState.setPendingTime('')
      const combined = combineDateTime(newDate, time)
      field.handleChange(combined || undefined)
    }

    const handleTimeChange = (newTime: string) => {
      fieldState.setPendingTime(date ? '' : newTime)
      const combined = combineDateTime(date, newTime)
      field.handleChange(combined || undefined)
    }

    return (
      <Field.Root
        ids={{ control: dateId, label: fieldLabelId }}
        invalid={hasError}
        required={resolved.required}
        disabled={resolved.disabled}
        readOnly={resolved.readOnly}
      >
        <FieldLabel label={resolved.label} tooltip={resolved.tooltip} required={resolved.required} />
        <HStack gap={2}>
          <VisuallyHidden id={dateLabelId}>{dateLabel}</VisuallyHidden>
          <VisuallyHidden id={timeLabelId}>{timeLabel}</VisuallyHidden>
          <Input
            type="date"
            aria-labelledby={`${labelPrefix}${dateLabelId}`}
            value={date}
            onChange={(e) => handleDateChange(e.target.value)}
            onBlur={field.handleBlur}
            min={minDate}
            max={maxDate}
            data-field-name={`${fullPath}-date`}
            flex={1}
          />
          <Input
            id={timeId}
            type="time"
            aria-labelledby={`${labelPrefix}${timeLabelId}`}
            value={time}
            onChange={(e) => handleTimeChange(e.target.value)}
            onBlur={field.handleBlur}
            step={timeStep * 60}
            data-field-name={`${fullPath}-time`}
            width="150px"
          />
        </HStack>
        <FieldError hasError={hasError} errorMessage={errorMessage} helperText={resolved.helperText} />
      </Field.Root>
    )
  },
})
