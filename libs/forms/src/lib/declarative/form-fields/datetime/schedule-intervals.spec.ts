import { describe, expect, it } from 'vitest'
import type { WeeklySchedule } from './field-schedule'
import {
  formatScheduleTime,
  parseScheduleTime,
  readWeeklySchedule,
  type ScheduleInterval,
  type ScheduleIntervalsDay,
  type ScheduleIntervalsWeek,
  validateScheduleIntervals,
  writeWeeklySchedule,
} from './schedule-intervals'

const off = { kind: 'off' } as const
const allDay = { kind: 'all-day' } as const
const interval = (startMinute: number, endMinute: number, endsNextDay = false): ScheduleInterval => ({
  startMinute,
  endMinute,
  endsNextDay,
})
const intervals = (...entries: ScheduleInterval[]): ScheduleIntervalsDay => ({ kind: 'intervals', intervals: entries })

function week(days: Partial<ScheduleIntervalsWeek> = {}): ScheduleIntervalsWeek {
  return {
    monday: off,
    tuesday: off,
    wednesday: off,
    thursday: off,
    friday: off,
    saturday: off,
    sunday: off,
    ...days,
  }
}

describe('schedule intervals', () => {
  it.each([
    ['соседние интервалы', week({ monday: intervals(interval(540, 720), interval(720, 1080)) })],
    ['перерыв', week({ monday: intervals(interval(540, 720), interval(780, 1080)) })],
    ['неделя выходных', week()],
    ['отдельные полные сутки', week({ friday: allDay })],
    ['ночная смена', week({ sunday: intervals(interval(1320, 120, true)) })],
    [
      'соседство воскресенья и понедельника',
      week({
        monday: intervals(interval(120, 180)),
        sunday: intervals(interval(1320, 120, true)),
      }),
    ],
    [
      'воскресенье заканчивается ровно в полночь',
      week({
        monday: allDay,
        sunday: intervals(interval(1320, 0, true)),
      }),
    ],
  ])('принимает %s', (_description, schedule) => {
    expect(validateScheduleIntervals(schedule)).toEqual([])
  })

  it.each([
    [interval(720, 720), 'invalid-range'],
    [interval(720, 720, true), 'invalid-range'],
    [interval(720, 180), 'invalid-range'],
    [interval(540, 1080, true), 'invalid-range'],
    [interval(-1, 120), 'invalid-minute'],
    [interval(30, 1440), 'invalid-minute'],
    [interval(30.5, 120), 'invalid-minute'],
    [interval(0, Number.NaN), 'invalid-minute'],
  ])('отклоняет неверный интервал %j', (entry, kind) => {
    expect(validateScheduleIntervals(week({ friday: intervals(entry) })))
      .toMatchObject([{ kind, target: { day: 'friday', intervalIndex: 0 } }])
  })

  it('требует выбрать выходной явно, если интервалы удалены', () => {
    expect(validateScheduleIntervals(week({ friday: intervals() })))
      .toEqual([{ kind: 'empty-intervals', day: 'friday' }])
  })

  it('определяет пересечение воскресенья с понедельником и сохраняет оба исходных индекса', () => {
    const schedule = week({
      monday: intervals(interval(180, 240), interval(60, 120)),
      sunday: intervals(interval(1320, 120, true)),
    })
    expect(validateScheduleIntervals(schedule)).toEqual([{
      kind: 'overlap',
      first: { day: 'monday', intervalIndex: 1 },
      second: { day: 'sunday', intervalIndex: 0 },
    }])
  })

  it('отмечает полные сутки при пересечении с заходом с предыдущего дня', () => {
    expect(validateScheduleIntervals(week({
      monday: allDay,
      sunday: intervals(interval(1320, 120, true)),
    }))).toEqual([{
      kind: 'overlap',
      first: { day: 'monday', intervalIndex: null },
      second: { day: 'sunday', intervalIndex: 0 },
    }])
  })

  it('сообщает один раз о паре, пересекающейся по обе стороны границы недели', () => {
    expect(validateScheduleIntervals(week({
      sunday: intervals(interval(1320, 120, true), interval(1380, 60, true)),
    }))).toEqual([{
      kind: 'overlap',
      first: { day: 'sunday', intervalIndex: 0 },
      second: { day: 'sunday', intervalIndex: 1 },
    }])
  })
})

describe('legacy weekly schedule translation', () => {
  it.each([['00:00', 0], ['09:05', 545], ['23:59', 1439]])('читает и восстанавливает %s', (clock, minutes) => {
    expect(parseScheduleTime(clock)).toBe(minutes)
    expect(formatScheduleTime(minutes)).toBe(clock)
  })

  it.each(['24:00', '09:60', '9:20', '', ' 09:00', '09:00\n'])('отклоняет нестандартное время %j', (clock) => {
    expect(parseScheduleTime(clock)).toBeUndefined()
  })

  it('переносит один интервал и выходные без мутации, включая пропущенные дни', () => {
    const legacy = Object.freeze({ monday: Object.freeze({ open: '09:00', close: '18:00' }), saturday: null })
    const read = readWeeklySchedule(legacy)
    expect(read).toEqual({ ok: true, value: week({ monday: intervals(interval(540, 1080)) }) })
    if (!read.ok) {
      return
    }

    const complete: WeeklySchedule = {
      monday: { open: '09:00', close: '18:00' },
      tuesday: null,
      wednesday: null,
      thursday: null,
      friday: null,
      saturday: null,
      sunday: null,
    }
    expect(writeWeeklySchedule(read.value)).toEqual({ ok: true, value: complete })
    expect(legacy).toEqual({ monday: { open: '09:00', close: '18:00' }, saturday: null })
  })

  it('сохраняет читаемые границы прежнего обратного интервала для исправления', () => {
    const read = readWeeklySchedule({ monday: { open: '18:00', close: '09:00' } })
    expect(read).toEqual({ ok: true, value: week({ monday: intervals(interval(1080, 540)) }) })
    if (read.ok) {
      expect(writeWeeklySchedule(read.value)).toEqual({
        ok: false,
        issues: [{ kind: 'invalid-range', target: { day: 'monday', intervalIndex: 0 } }],
      })
    }
  })

  it('возвращает обе непереводимые границы, не теряя остальные дни молча', () => {
    expect(readWeeklySchedule({ wednesday: { open: 'вручную', close: '24:00' } })).toEqual({
      ok: false,
      issues: [
        { kind: 'invalid-clock', day: 'wednesday', boundary: 'open', value: 'вручную' },
        { kind: 'invalid-clock', day: 'wednesday', boundary: 'close', value: '24:00' },
      ],
    })
  })

  it('не сокращает два рабочих периода, полные сутки и ночную смену для прежнего формата', () => {
    const schedule = week({
      monday: intervals(interval(540, 720), interval(780, 1080)),
      wednesday: allDay,
      friday: intervals(interval(1320, 120, true)),
    })
    expect(writeWeeklySchedule(schedule)).toEqual({
      ok: false,
      issues: [
        { kind: 'not-representable', day: 'monday', reason: 'multiple-intervals' },
        { kind: 'not-representable', day: 'wednesday', reason: 'all-day' },
        { kind: 'not-representable', day: 'friday', reason: 'overnight' },
      ],
    })
  })
})
