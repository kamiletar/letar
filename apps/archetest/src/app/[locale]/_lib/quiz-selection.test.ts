import { expect, it, vi } from 'vitest'
import { selectQuizPortion } from './quiz-selection'
import { fisherYatesShuffle, stratifiedSelect } from './stratified-shuffle'

const bank = Array.from({ length: 130 }, (_, sortOrder) => ({ id: String(sortOrder), sortOrder }))

it('для прогноза вся случайность берётся из переданного источника', () => {
  const spy = vi.spyOn(Math, 'random')
  try {
    const pick = () => stratifiedSelect(bank, 48, () => 0.2)
    expect(pick()).toEqual(pick())
    expect(fisherYatesShuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1])
    expect(spy).not.toHaveBeenCalled()
  } finally {
    spy.mockRestore()
  }
})

it('берёт новые места раньше обновлённых и ограничивает длину хвоста', () => {
  const fresh = bank.slice(0, 46)
  const selected = selectQuizPortion({ fresh, updated: bank.slice(46) }, 48)
  expect(selected.slice(0, 46)).toEqual(expect.arrayContaining(fresh))
  expect(selected).toHaveLength(48)
  expect(new Set(selected).size).toBe(48)
  expect(selectQuizPortion({ fresh, updated: [] }, 48)).toHaveLength(46)
})
