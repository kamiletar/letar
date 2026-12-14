import type { DayOfWeek, WeeklySchedule } from './field-schedule'

export const SCHEDULE_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const satisfies readonly DayOfWeek[]

const minutesPerDay = 24 * 60
const minutesPerWeek = SCHEDULE_DAYS.length * minutesPerDay

export interface ScheduleInterval {
  readonly startMinute: number
  readonly endMinute: number
  readonly endsNextDay: boolean
}

export type ScheduleIntervalsDay =
  | { readonly kind: 'off' }
  | { readonly kind: 'all-day' }
  | { readonly kind: 'intervals'; readonly intervals: readonly ScheduleInterval[] }

export type ScheduleIntervalsWeek = Readonly<Record<DayOfWeek, ScheduleIntervalsDay>>

export interface ScheduleIntervalTarget {
  readonly day: DayOfWeek
  /** Для режима полных суток индекс не нужен. */
  readonly intervalIndex: number | null
}

export type ScheduleIntervalIssue =
  | { readonly kind: 'empty-intervals'; readonly day: DayOfWeek }
  | {
    readonly kind: 'invalid-minute'
    readonly target: ScheduleIntervalTarget
    readonly boundary: 'startMinute' | 'endMinute'
  }
  | { readonly kind: 'invalid-range'; readonly target: ScheduleIntervalTarget }
  | {
    readonly kind: 'overlap'
    readonly first: ScheduleIntervalTarget
    readonly second: ScheduleIntervalTarget
  }

interface LegacyReadIssue {
  readonly kind: 'invalid-clock'
  readonly day: DayOfWeek
  readonly boundary: 'open' | 'close'
  readonly value: unknown
}

type LegacyWriteIssue = ScheduleIntervalIssue | {
  readonly kind: 'not-representable'
  readonly day: DayOfWeek
  readonly reason: 'all-day' | 'multiple-intervals' | 'overnight'
}

type ScheduleResult<T, Issue> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly issues: readonly Issue[] }

function isClockMinute(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < minutesPerDay
}

export function parseScheduleTime(value: unknown): number | undefined {
  if (typeof value !== 'string' || value.length !== 5) {
    return undefined
  }
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  return match ? Number(match[1]) * 60 + Number(match[2]) : undefined
}

export function formatScheduleTime(minute: number): string | undefined {
  if (!isClockMinute(minute)) {
    return undefined
  }
  const hours = String(Math.floor(minute / 60)).padStart(2, '0')
  const minutes = String(minute % 60).padStart(2, '0')
  return `${hours}:${minutes}`
}

interface WeekSegment {
  readonly start: number
  readonly end: number
  readonly id: number
  readonly target: ScheduleIntervalTarget
}

function addSegment(segments: WeekSegment[], start: number, end: number, target: ScheduleIntervalTarget) {
  const id = segments.length
  segments.push({ start, end: Math.min(end, minutesPerWeek), id, target })
  if (end > minutesPerWeek) {
    segments.push({ start: 0, end: end - minutesPerWeek, id, target })
  }
}

/** Собирает ошибки без изменения порядка и значений исходных интервалов. */
export function validateScheduleIntervals(week: ScheduleIntervalsWeek): ScheduleIntervalIssue[] {
  const issues: ScheduleIntervalIssue[] = []
  const segments: WeekSegment[] = []

  for (const [dayIndex, day] of SCHEDULE_DAYS.entries()) {
    const offset = dayIndex * minutesPerDay
    const daySchedule = week[day]
    if (daySchedule.kind === 'off') {
      continue
    }
    if (daySchedule.kind === 'all-day') {
      addSegment(segments, offset, offset + minutesPerDay, { day, intervalIndex: null })
      continue
    }
    if (daySchedule.intervals.length === 0) {
      issues.push({ kind: 'empty-intervals', day })
    }

    for (const [intervalIndex, { startMinute, endMinute, endsNextDay }] of daySchedule.intervals.entries()) {
      const target = { day, intervalIndex }
      const startValid = isClockMinute(startMinute)
      const endValid = isClockMinute(endMinute)
      if (!startValid) {
        issues.push({ kind: 'invalid-minute', target, boundary: 'startMinute' })
      }
      if (!endValid) {
        issues.push({ kind: 'invalid-minute', target, boundary: 'endMinute' })
      }
      if (!startValid || !endValid) {
        continue
      }

      const end = endMinute + (endsNextDay ? minutesPerDay : 0)
      const duration = end - startMinute
      if (typeof endsNextDay !== 'boolean' || duration <= 0 || duration >= minutesPerDay) {
        issues.push({ kind: 'invalid-range', target })
        continue
      }
      addSegment(segments, offset + startMinute, offset + end, target)
    }
  }

  segments.sort((left, right) => left.start - right.start || left.id - right.id)
  const knownPairs = new Set<string>()
  let active: WeekSegment[] = []
  for (const segment of segments) {
    // Конец исключён, поэтому завершившиеся к началу сегмента не пересекаются.
    active = active.filter(({ end }) => end > segment.start)
    for (const previous of active) {
      if (previous.id === segment.id) {
        continue
      }
      const [first, second] = previous.id < segment.id ? [previous, segment] : [segment, previous]
      const pair = `${first.id}:${second.id}`
      if (!knownPairs.has(pair)) {
        knownPairs.add(pair)
        issues.push({ kind: 'overlap', first: first.target, second: second.target })
      }
    }
    active.push(segment)
  }

  return issues
}

/** Сохраняет читаемые границы прежних интервалов, включая значения, требующие исправления. */
export function readWeeklySchedule(
  legacy: Readonly<Partial<WeeklySchedule>>,
): ScheduleResult<ScheduleIntervalsWeek, LegacyReadIssue> {
  const week = {} as Record<DayOfWeek, ScheduleIntervalsDay>
  const issues: LegacyReadIssue[] = []

  for (const day of SCHEDULE_DAYS) {
    const slot = legacy[day]
    if (slot === null || slot === undefined) {
      week[day] = { kind: 'off' }
      continue
    }
    const startMinute = parseScheduleTime(slot.open)
    const endMinute = parseScheduleTime(slot.close)
    if (startMinute === undefined) {
      issues.push({ kind: 'invalid-clock', day, boundary: 'open', value: slot.open })
    }
    if (endMinute === undefined) {
      issues.push({ kind: 'invalid-clock', day, boundary: 'close', value: slot.close })
    }
    if (startMinute !== undefined && endMinute !== undefined) {
      week[day] = { kind: 'intervals', intervals: [{ startMinute, endMinute, endsNextDay: false }] }
    }
  }

  return issues.length > 0 ? { ok: false, issues } : { ok: true, value: week }
}

/** Возвращает прежний формат только для недели, которую он хранит целиком. */
export function writeWeeklySchedule(week: ScheduleIntervalsWeek): ScheduleResult<WeeklySchedule, LegacyWriteIssue> {
  const legacy = {} as WeeklySchedule
  const issues: LegacyWriteIssue[] = validateScheduleIntervals(week)

  for (const day of SCHEDULE_DAYS) {
    const daySchedule = week[day]
    if (daySchedule.kind === 'off') {
      legacy[day] = null
      continue
    }
    if (daySchedule.kind === 'all-day') {
      issues.push({ kind: 'not-representable', day, reason: 'all-day' })
      continue
    }
    if (daySchedule.intervals.length > 1) {
      issues.push({ kind: 'not-representable', day, reason: 'multiple-intervals' })
      continue
    }
    const slot = daySchedule.intervals[0]
    if (!slot) {
      continue
    }
    if (slot.endsNextDay) {
      issues.push({ kind: 'not-representable', day, reason: 'overnight' })
      continue
    }
    const open = formatScheduleTime(slot.startMinute)
    const close = formatScheduleTime(slot.endMinute)
    if (open !== undefined && close !== undefined) {
      legacy[day] = { open, close }
    }
  }

  return issues.length > 0 ? { ok: false, issues } : { ok: true, value: legacy }
}
