import { describe, expect, it } from 'vitest'
import bank from '../../../../prisma/questions-dump.json'
import { ALL_SCALE_CODES } from '../_data/personality-types'
import { buildMeasurementForm, scoreMeasurement } from './scale-measurement'

const active = bank.filter((row) => row.active)

describe('повторный замер', () => {
  it('доступен по всем публичным шкалам на обоих языках', () => {
    for (const scale of ALL_SCALE_CODES) {
      for (const locale of ['ru', 'en'] as const) {
        const form = buildMeasurementForm(active, scale, locale)
        expect(form, scale + ' ' + locale).not.toBeNull()
        expect(form!.questions.length).toBeGreaterThanOrEqual(5)
        expect(form!.questions.length).toBeLessThanOrEqual(15)
      }
    }
  })

  it('сохраняет серию при перестановке банка и меняет её с формулировкой или языком', () => {
    const scale = 'PAR'
    const form = buildMeasurementForm(active, scale, 'ru')!
    const id = form.questions[0]!.id
    expect(buildMeasurementForm([...active].reverse(), scale, 'ru')?.series).toBe(form.series)
    expect(buildMeasurementForm(active, scale, 'en')?.series).not.toBe(form.series)
    const changed = active.map((row) => row.id === id ? { ...row, scenario: row.scenario + '?' } : row)
    expect(buildMeasurementForm(changed, scale, 'ru')?.series).not.toBe(form.series)
  })

  it('различает нулевую оценку и незаполненный набор', () => {
    const scale = 'PAR'
    const form = buildMeasurementForm(active, scale, 'ru')!
    const zero = Object.fromEntries(form.questions.map(({ id, weights }) => [id, weights.indexOf(0)]))
    const max = Object.fromEntries(form.questions.map(({ id, weights }) => [id, weights.indexOf(Math.max(...weights))]))
    expect(scoreMeasurement(form, scale, zero)).toBe(0)
    expect(scoreMeasurement(form, scale, max)).toBe(100)
    expect(scoreMeasurement(form, scale, { ...zero, [form.questions[0]!.id]: -1 })).toBeNull()
    expect(scoreMeasurement(form, scale, {})).toBeNull()
  })
})
