import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getGrowthPractices, GROWTH_PRACTICES_VERSION } from '../_data/growth-practices'
import {
  readPracticeBookmark,
  recordPracticeOutcome,
  removePracticeBookmark,
  resolvePracticeBookmark,
  savePracticeBookmark,
} from './practice-bookmark'

describe('закладка практики', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('пишет только указатель владельца, заменяет его и удаляет отдельно от остальных данных', () => {
    localStorage.setItem('other-data', 'keep')
    expect(savePracticeBookmark('a', 'PAR', 0)).toBe(true)
    expect(savePracticeBookmark('a', 'PAR', 1)).toBe(true)
    expect(readPracticeBookmark('b')).toBeNull()
    const raw = readPracticeBookmark('a')
    expect(JSON.parse(raw!)).toEqual({ version: GROWTH_PRACTICES_VERSION, code: 'PAR', index: 1 })
    expect(resolvePracticeBookmark(raw)?.practice).toEqual(getGrowthPractices('PAR')[1])
    expect(removePracticeBookmark('a')).toBe(true)
    expect(readPracticeBookmark('a')).toBeNull()
    expect(localStorage.getItem('other-data')).toBe('keep')
  })

  it('привязывает отклик к конкретной практике и защищает новую закладку от старой вкладки', () => {
    savePracticeBookmark('a', 'OBC', 1)
    expect(recordPracticeOutcome('a', 'OBC', 1, 'helped')).toBe(true)
    savePracticeBookmark('a', 'OBC', 1)
    expect(resolvePracticeBookmark(readPracticeBookmark('a'))?.outcome).toBe('helped')
    expect(recordPracticeOutcome('b', 'OBC', 1, 'hard')).toBe(false)
    savePracticeBookmark('a', 'PAR', 1)
    expect(recordPracticeOutcome('a', 'OBC', 1, 'later')).toBe(false)
    expect(resolvePracticeBookmark(readPracticeBookmark('a'))?.outcome).toBeUndefined()
    expect(recordPracticeOutcome('a', 'PAR', 1, 'hard')).toBe(true)
    expect(removePracticeBookmark('a')).toBe(true)
    expect(readPracticeBookmark('a')).toBeNull()
  })

  it('опускает повреждённую запись или указатель на неизвестную практику', () => {
    expect(resolvePracticeBookmark('{')).toBeNull()
    const invalidPointers = [
      { version: GROWTH_PRACTICES_VERSION + 1, code: 'PAR', index: 0 },
      { version: GROWTH_PRACTICES_VERSION, code: 'unknown', index: 0 },
      { version: GROWTH_PRACTICES_VERSION, code: 'PAR', index: 999 },
      { version: GROWTH_PRACTICES_VERSION, code: 'PAR', index: 0.5 },
    ]
    for (const pointer of invalidPointers) {
      expect(resolvePracticeBookmark(JSON.stringify(pointer))).toBeNull()
    }
    expect(savePracticeBookmark('a', 'PAR', 999)).toBe(false)
  })

  it('отказ браузера безопасен при чтении, записи и удалении', () => {
    const blocked = () => {
      throw new DOMException('storage denied', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked)
    expect(savePracticeBookmark('a', 'PAR', 0)).toBe(false)
    expect(readPracticeBookmark('a')).toBeNull()
    expect(removePracticeBookmark('a')).toBe(false)
  })
})
