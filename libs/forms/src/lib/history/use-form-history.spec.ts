import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useFormHistory } from './use-form-history'

// Мок TanStack Form store
function createMockForm<T>(initialValues: T) {
  let values = { ...initialValues } as T
  const listeners = new Set<() => void>()

  return {
    state: {
      get values() {
        return values
      },
    },
    store: {
      subscribe: (cb: () => void) => {
        listeners.add(cb)
        return () => listeners.delete(cb)
      },
    },
    setFieldValue: (field: string, value: unknown) => {
      ;(values as Record<string, unknown>)[field] = value
    },
    reset: () => {
      values = { ...initialValues } as T
    },
    _notify: () => {
      for (const cb of listeners) {
        cb()
      }
    },
    _setValues: (v: T) => {
      values = v
    },
  }
}

describe('useFormHistory', () => {
  it('отменяет отложенную запись при смене ключа и ведёт историю при отказе хранилища', async () => {
    vi.useFakeTimers()
    const first = 'history-record-first'
    const second = 'history-record-second'
    const form = createMockForm({ title: 'Первая запись' })
    sessionStorage.setItem(second, '{broken JSON')
    const { result, rerender, unmount } = renderHook(
      ({ key }) => useFormHistory(form, { persist: true, persistKey: key, debounceMs: 20 }),
      { initialProps: { key: first } },
    )
    try {
      await act(async () => vi.advanceTimersByTimeAsync(1))
      const originalFirst = sessionStorage.getItem(first)
      expect(originalFirst).toContain('Первая запись')
      act(() => {
        form._setValues({ title: 'Черновик первой записи' })
        form._notify()
      })
      form._setValues({ title: 'Вторая запись' })
      rerender({ key: second })
      expect(result.current.history).toEqual([])
      await act(async () => vi.advanceTimersByTimeAsync(30))
      expect(sessionStorage.getItem(first)).toBe(originalFirst)
      expect(result.current.history.map((entry) => entry.values)).toEqual([{ title: 'Вторая запись' }])

      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Хранилище недоступно')
      })
      act(() => {
        form._setValues({ title: 'Новый заголовок' })
        form._notify()
      })
      await act(async () => vi.advanceTimersByTimeAsync(20))
      expect(result.current.canUndo).toBe(true)
      act(() => result.current.undo())
      expect(form.state.values.title).toBe('Вторая запись')
    } finally {
      unmount()
      vi.restoreAllMocks()
      vi.useRealTimers()
      for (const key of [first, second]) {
        sessionStorage.removeItem(key)
        sessionStorage.removeItem(`${key}-index`)
      }
    }
  })

  it('позволяет отменить и повторить правку без сохранения в хранилище', async () => {
    vi.useFakeTimers()
    const form = createMockForm({ title: 'Первое' })
    const write = vi.spyOn(Storage.prototype, 'setItem')
    const { result, unmount } = renderHook(() => useFormHistory(form, { debounceMs: 20 }))
    try {
      await act(async () => vi.advanceTimersByTimeAsync(1))
      act(() => {
        form._setValues({ title: 'Второе' })
        form._notify()
      })
      await act(async () => vi.advanceTimersByTimeAsync(20))
      act(() => result.current.undo())
      expect(form.state.values.title).toBe('Первое')
      act(() => result.current.redo())
      expect(form.state.values.title).toBe('Второе')
      expect(write).not.toHaveBeenCalled()
    } finally {
      unmount()
      write.mockRestore()
      vi.useRealTimers()
    }
  })

  it('исключает защищённый массив из старых и новых снимков и сохраняет его при отмене', async () => {
    vi.useFakeTimers()
    const key = 'history-sensitive-test'
    const marker = 'synthetic-sensitive'
    const initial = { title: 'Первое', rows: [{ password: marker }, { password: 'ещё' }] }
    const form = createMockForm(initial)
    sessionStorage.setItem(key, JSON.stringify([{ values: initial, timestamp: 0 }]))
    sessionStorage.setItem(`${key}-index`, '0')
    const { result, unmount } = renderHook(() =>
      useFormHistory(form, {
        persist: true,
        persistKey: key,
        sensitivePaths: ['rows[0].password'],
        debounceMs: 20,
      })
    )
    try {
      expect(JSON.stringify(result.current.history)).not.toContain(marker)
      await act(async () => vi.advanceTimersByTimeAsync(1))
      expect(result.current.history).toEqual([{ values: { title: 'Первое' }, timestamp: 0 }])
      const rows = [...initial.rows].reverse()
      act(() => {
        form._setValues({ title: 'Первое', rows })
        form._notify()
      })
      await act(async () => vi.advanceTimersByTimeAsync(20))
      expect(result.current.canUndo).toBe(false)
      act(() => {
        form._setValues({ title: 'Второе', rows })
        form._notify()
      })
      await act(async () => vi.advanceTimersByTimeAsync(20))
      expect(result.current.canUndo).toBe(true)
      expect(sessionStorage.getItem(key)).not.toContain(marker)
      act(() => result.current.undo())
      expect(form.state.values).toEqual({ title: 'Первое', rows })
      act(() => result.current.redo())
      expect(form.state.values).toEqual({ title: 'Второе', rows })
      act(() => result.current.clear())
      expect(result.current.history.map((entry) => entry.values)).toEqual([{ title: 'Второе' }])
      expect(sessionStorage.getItem(key)).not.toContain(marker)
    } finally {
      unmount()
      vi.useRealTimers()
      sessionStorage.removeItem(key)
      sessionStorage.removeItem(`${key}-index`)
    }
  })
})

describe('useFormHistory types', () => {
  it('HistoryEntry содержит values и timestamp', () => {
    const entry = { values: { name: 'test' }, timestamp: Date.now() }
    expect(entry.values.name).toBe('test')
    expect(entry.timestamp).toBeGreaterThan(0)
  })

  it('createMockForm подписка работает', () => {
    const form = createMockForm({ name: '' })
    const cb = vi.fn()
    const unsub = form.store.subscribe(cb)
    form._notify()
    expect(cb).toHaveBeenCalledOnce()
    unsub()
    form._notify()
    expect(cb).toHaveBeenCalledOnce() // не вызван повторно после unsub
  })

  it('createMockForm setFieldValue обновляет значения', () => {
    const form = createMockForm({ name: '', email: '' })
    form.setFieldValue('name', 'John')
    expect(form.state.values.name).toBe('John')
  })
})
