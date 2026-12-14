'use client'

import { Box, Button, chakra, Field, HStack, Input, NativeSelect, Stack, Text } from '@chakra-ui/react'
import { useFormI18n } from '@letar/forms-react'
import type { AnyFieldApi } from '@tanstack/react-form'
import { type ReactElement, type ReactNode, useId, useLayoutEffect, useRef } from 'react'
import type { BaseFieldProps } from '../../types'
import { FieldLabel, getFieldErrors, useResolvedFieldProps } from '../base'
import { resolveFieldDefaultString } from '../base/field-default-strings'
import type { DayOfWeek, WeeklySchedule } from './field-schedule'
import {
  formatScheduleTime,
  parseScheduleTime,
  readWeeklySchedule,
  SCHEDULE_DAYS,
  type ScheduleInterval,
  type ScheduleIntervalIssue,
  type ScheduleIntervalsDay,
  type ScheduleIntervalsWeek,
  type ScheduleIntervalTarget,
  validateScheduleIntervals,
} from './schedule-intervals'

export interface ScheduleIntervalsFieldProps
  extends Omit<BaseFieldProps, 'placeholder' | 'asyncValidate' | 'asyncDebounce' | 'asyncTrigger'>
{
  /** Видимые дни. Копирование меняет только видимые дни со вторника по пятницу. */
  days?: readonly DayOfWeek[]
}

const copyDays: readonly DayOfWeek[] = ['tuesday', 'wednesday', 'thursday', 'friday']
const emptyTime = -1
const defaultInterval = { startMinute: 9 * 60, endMinute: 18 * 60, endsNextDay: false }

const messages = {
  en: {
    mode: 'day mode',
    off: 'Day off',
    allDay: 'All day',
    intervals: 'Intervals',
    interval: 'interval',
    nextDay: 'Ends next day',
    add: 'Add interval',
    remove: 'Remove',
    copy: 'Copy Monday to visible weekdays',
    overlap: (first: string, second: string) => `${first} overlaps ${second}.`,
    time: (target: string) => `${target}: enter a valid start and end time.`,
    range: (target: string) => `${target}: enter a time range shorter than 24 hours with the end after the start.`,
    empty: (day: string) => `${day}: add an interval or choose another day mode.`,
    legacy: (day: string) =>
      `${day}: the saved schedule contains an invalid time. Correct the source value before editing.`,
  },
  ru: {
    mode: 'режим дня',
    off: 'Выходной',
    allDay: 'Круглосуточно',
    intervals: 'Интервалы',
    interval: 'интервал',
    nextDay: 'На следующий день',
    add: 'Добавить интервал',
    remove: 'Удалить',
    copy: 'Скопировать понедельник в видимые будни',
    overlap: (first: string, second: string) => `${first} пересекается с ${second}.`,
    time: (target: string) => `${target}: укажите корректное время начала и конца.`,
    range: (target: string) => `${target}: укажите период короче суток, у которого конец позже начала.`,
    empty: (day: string) => `${day}: добавьте интервал или выберите другой режим дня.`,
    legacy: (day: string) =>
      `${day}: в сохранённом расписании неверное время. Исправьте исходное значение перед редактированием.`,
  },
}

type DayNames = Record<DayOfWeek, string>
type EditorText = typeof messages.en & { start: string; end: string }
type ScheduleValue = ScheduleIntervalsWeek | Readonly<Partial<WeeklySchedule>> | undefined

function isIntervalSchedule(value: ScheduleValue): value is ScheduleIntervalsWeek {
  return SCHEDULE_DAYS.every((day) => {
    const entry = value?.[day]
    return Boolean(entry && 'kind' in entry)
  })
}

function readSchedule(value: ScheduleValue) {
  return isIntervalSchedule(value) ? { ok: true as const, value } : readWeeklySchedule(value ?? {})
}

function describeTarget({ day, intervalIndex }: ScheduleIntervalTarget, days: DayNames, t: EditorText): string {
  return intervalIndex === null ? days[day] : `${days[day]}, ${t.interval} ${intervalIndex + 1}`
}

function describeIssue(issue: ScheduleIntervalIssue, days: DayNames, t: EditorText) {
  if (issue.kind === 'overlap') {
    return {
      targets: [issue.first, issue.second],
      message: t.overlap(describeTarget(issue.first, days, t), describeTarget(issue.second, days, t)),
    }
  }
  if (issue.kind === 'empty-intervals') {
    return { targets: [{ day: issue.day, intervalIndex: null }], message: t.empty(days[issue.day]) }
  }
  const name = describeTarget(issue.target, days, t)
  return { targets: [issue.target], message: issue.kind === 'invalid-minute' ? t.time(name) : t.range(name) }
}

function describeLegacyIssues(issues: readonly { day: DayOfWeek }[], days: DayNames, t: EditorText): string {
  return [...new Set(issues.map(({ day }) => t.legacy(days[day])))].join(' ')
}

function copyDay(day: ScheduleIntervalsDay): ScheduleIntervalsDay {
  return day.kind === 'intervals' ? { ...day, intervals: day.intervals.map((slot) => ({ ...slot })) } : { ...day }
}

interface EditorProps {
  field: AnyFieldApi
  path: string
  label: ReactNode
  helperText: ScheduleIntervalsFieldProps['helperText']
  tooltip: ScheduleIntervalsFieldProps['tooltip']
  required: boolean | undefined
  locked: boolean
  days: readonly DayOfWeek[]
  names: DayNames
  t: EditorText
}

function ScheduleIntervalsEditor(
  { field, path, label, helperText, tooltip, required, locked, days, names, t }: EditorProps,
) {
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const focusId = useRef<string>(undefined)
  const result = readSchedule(field.state.value as ScheduleValue)
  const week = result.ok ? result.value : undefined
  const issues = week ? validateScheduleIntervals(week).map((issue) => describeIssue(issue, names, t)) : []
  const legacyMessage = result.ok ? '' : describeLegacyIssues(result.issues, names, t)
  const { hasError, errorMessage } = getFieldErrors(field)
  const helperId = helperText ? `${id}-helper` : undefined
  const errorId = !issues.length && hasError ? `${id}-error` : undefined
  const copyTargets = days.includes('monday') ? copyDays.filter((day) => days.includes(day)) : []
  const prefix = typeof label === 'string' && label ? label : path

  useLayoutEffect(() => {
    if (focusId.current) {
      rootRef.current?.ownerDocument.getElementById(focusId.current)?.focus()
      focusId.current = undefined
    }
  }, [week])

  const descriptions = (day: DayOfWeek, intervalIndex: number | null) => {
    const matches = issues.flatMap(({ targets }, index) =>
      targets.some((target) => target.day === day && target.intervalIndex === intervalIndex)
        ? [`${id}-issue-${index}`]
        : []
    )
    return {
      'aria-describedby': [helperId, errorId, ...matches].filter(Boolean).join(' ') || undefined,
      'aria-invalid': Boolean(matches.length || errorId) || undefined,
    }
  }

  const changeWeek = (day: DayOfWeek, entry: ScheduleIntervalsDay) => {
    if (week) {
      field.handleChange({ ...week, [day]: entry })
    }
  }

  return (
    <Field.Root
      ref={rootRef}
      data-field-name={path}
      role="group"
      aria-labelledby={label ? `${id}-label` : undefined}
      aria-label={label ? undefined : path}
      required={required}
    >
      <Box id={`${id}-label`}>
        <FieldLabel label={label} tooltip={tooltip} required={required} />
      </Box>
      {helperText && <Text id={helperId} color="fg.muted" fontSize="sm">{helperText}</Text>}
      {legacyMessage && <Text color="fg.error" role="status">{legacyMessage}</Text>}
      {week && copyTargets.length > 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={locked}
          onClick={() => {
            const next = { ...week }
            for (const day of copyTargets) {
              next[day] = copyDay(week.monday)
            }
            field.handleChange(next)
          }}
        >
          {t.copy}
        </Button>
      )}
      <Stack w="full" gap="3">
        {week && days.map((day) => {
          const entry = week[day]
          const dayId = `${id}-${day}`
          const removeInterval = (index: number, intervals: readonly ScheduleInterval[]) => {
            const remaining = intervals.filter((_, at) => at !== index)
            focusId.current = remaining.length ? `${dayId}-${Math.max(0, index - 1)}-start` : `${dayId}-mode`
            changeWeek(day, remaining.length ? { kind: 'intervals', intervals: remaining } : { kind: 'off' })
          }
          return (
            <Box key={day} as="fieldset" borderWidth="1px" rounded="md" p="3" minW="0">
              <Text as="legend" fontWeight="medium" px="1">{names[day]}</Text>
              <Stack gap="3" align="start">
                <NativeSelect.Root size="sm" w="auto" disabled={locked}>
                  <NativeSelect.Field
                    id={`${dayId}-mode`}
                    aria-label={`${prefix}, ${names[day]}, ${t.mode}`}
                    {...descriptions(day, null)}
                    value={entry.kind}
                    onBlur={field.handleBlur}
                    onChange={({ currentTarget }) => {
                      const mode = currentTarget.value
                      if (mode === 'intervals') {
                        changeWeek(day, { kind: mode, intervals: [defaultInterval] })
                      } else if (mode === 'all-day' || mode === 'off') {
                        changeWeek(day, { kind: mode })
                      }
                    }}
                  >
                    <option value="off">{t.off}</option>
                    <option value="all-day">{t.allDay}</option>
                    <option value="intervals">{t.intervals}</option>
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
                {entry.kind === 'intervals' && (
                  <>
                    {entry.intervals.map((interval, index) => {
                      const slotId = `${dayId}-${index}`
                      const slotLabel = `${prefix}, ${names[day]}, ${t.interval} ${index + 1}`
                      const update = (slot: ScheduleInterval) => {
                        changeWeek(day, {
                          kind: 'intervals',
                          intervals: entry.intervals.map((current, at) => at === index ? slot : current),
                        })
                      }
                      return (
                        <Stack key={slotId} role="group" aria-label={slotLabel} w="full" gap="2">
                          <HStack align="start" gap="2" wrap="wrap">
                            {(['startMinute', 'endMinute'] as const).map((boundary) => {
                              const isStart = boundary === 'startMinute'
                              const inputId = `${slotId}-${isStart ? 'start' : 'end'}`
                              const name = isStart ? t.start : t.end
                              return (
                                <Stack key={boundary} gap="1" minW="0">
                                  <chakra.label htmlFor={inputId} fontSize="sm">{name}</chakra.label>
                                  <Input
                                    id={inputId}
                                    type="time"
                                    size="sm"
                                    aria-label={`${slotLabel}, ${name}`}
                                    {...descriptions(day, index)}
                                    value={formatScheduleTime(interval[boundary]) ?? ''}
                                    step={60}
                                    disabled={locked}
                                    onBlur={field.handleBlur}
                                    onChange={({ currentTarget }) => {
                                      update({
                                        ...interval,
                                        [boundary]: parseScheduleTime(currentTarget.value) ?? emptyTime,
                                      })
                                    }}
                                  />
                                </Stack>
                              )
                            })}
                          </HStack>
                          <HStack wrap="wrap" gap="2">
                            <HStack as="label" gap="2">
                              <input
                                type="checkbox"
                                id={`${slotId}-overnight`}
                                aria-label={`${slotLabel}, ${t.nextDay.toLocaleLowerCase()}`}
                                {...descriptions(day, index)}
                                checked={interval.endsNextDay}
                                disabled={locked}
                                onBlur={field.handleBlur}
                                onChange={({ currentTarget }) =>
                                  update({ ...interval, endsNextDay: currentTarget.checked })}
                              />
                              <Text fontSize="sm">{t.nextDay}</Text>
                            </HStack>
                            <Button
                              type="button"
                              size="xs"
                              variant="ghost"
                              disabled={locked}
                              aria-label={`${slotLabel}, ${t.remove.toLocaleLowerCase()}`}
                              onClick={() => removeInterval(index, entry.intervals)}
                            >
                              {t.remove}
                            </Button>
                          </HStack>
                        </Stack>
                      )
                    })}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={locked}
                      aria-label={`${prefix}, ${names[day]}, ${t.add.toLocaleLowerCase()}`}
                      onClick={() =>
                        changeWeek(day, { kind: 'intervals', intervals: [...entry.intervals, defaultInterval] })}
                    >
                      {t.add}
                    </Button>
                  </>
                )}
              </Stack>
            </Box>
          )
        })}
      </Stack>
      <Stack role="status" gap="1">
        {issues.map(({ message }, index) => (
          <Text key={`${message}-${index}`} id={`${id}-issue-${index}`} color="fg.error" fontSize="sm">{message}</Text>
        ))}
      </Stack>
      {errorId && !legacyMessage && <Text id={errorId} color="fg.error" fontSize="sm">{errorMessage}</Text>}
    </Field.Root>
  )
}

/** Chakra-поле, подключаемое как ScheduleIntervals через createForm({ extraFields }). */
export function ScheduleIntervalsField({
  name,
  label,
  helperText,
  required,
  tooltip,
  disabled,
  readOnly,
  days = SCHEDULE_DAYS,
}: ScheduleIntervalsFieldProps): ReactElement {
  const resolved = useResolvedFieldProps(name, { label, helperText, required, tooltip, disabled, readOnly })
  const i18n = useFormI18n()
  const language = i18n?.locale.toLowerCase().split('-')[0] === 'ru' ? 'ru' : 'en'
  const names = Object.fromEntries(
    SCHEDULE_DAYS.map((day) => [day, resolveFieldDefaultString(i18n, `formField.schedule.${day}`)]),
  ) as DayNames
  const t = {
    ...messages[language],
    start: resolveFieldDefaultString(i18n, 'formField.schedule.start'),
    end: resolveFieldDefaultString(i18n, 'formField.schedule.end'),
  }

  return (
    <resolved.form.Field
      name={resolved.fullPath}
      validators={{
        onSubmit: ({ value }: { value: ScheduleValue }) => {
          if (resolved.disabled || resolved.readOnly) {
            return undefined
          }
          const schedule = readSchedule(value)
          if (!schedule.ok) {
            return describeLegacyIssues(schedule.issues, names, t)
          }
          return validateScheduleIntervals(schedule.value).map((issue) => describeIssue(issue, names, t).message).join(
            ' ',
          )
            || undefined
        },
      }}
    >
      {(field: AnyFieldApi) => (
        <ScheduleIntervalsEditor
          field={field}
          path={resolved.fullPath}
          label={resolved.label}
          helperText={resolved.helperText}
          tooltip={resolved.tooltip}
          required={resolved.required}
          locked={Boolean(resolved.disabled || resolved.readOnly)}
          days={days}
          names={names}
          t={t}
        />
      )}
    </resolved.form.Field>
  )
}
