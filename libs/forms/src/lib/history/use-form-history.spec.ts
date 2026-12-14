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
    setFieldValue: vi.fn((field: string, value: unknown) => {
      const parts = field.replace(/\[(\d+)\]/g, '.$1').split('.')
      const key = parts.pop()!
      let parent = values as Record<string, unknown>
      for (const part of parts) {
        parent = parent[part] as Record<string, unknown>
      }
      parent[key] = value
    }),
    validateField: vi.fn(),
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

describe('выборочное восстановление истории формы', () => {
  it('сравнивает с сохранённым значением и восстанавливает только выбранный путь по ключу после сортировки', async () => {
    vi.useFakeTimers()
    const saved = {
      title: 'Сохранённая запись',
      rows: [{ id: 'a', name: 'А', note: 'a' }, { id: 'b', name: 'Б', note: 'b' }],
    }
    const form = createMockForm(saved)
    const { result, unmount } = renderHook(() => useFormHistory(form, { debounceMs: 20 }))
    try {
      await act(async () => vi.advanceTimersByTimeAsync(1))
      const version = result.current.history[0]
      const target = { arrayPath: 'rows', keyField: 'id', key: 'a', path: 'name' }
      act(() => {
        form._setValues({
          title: 'Правка заголовка',
          rows: [saved.rows[1], { id: 'a', name: 'Правка А', note: 'Соседняя правка' }],
        })
        form._notify()
      })
      expect(result.current.comparePath(target, saved)).toEqual({
        status: 'changed',
        current: 'Правка А',
        saved: 'А',
      })

      await act(async () => {
        await expect(result.current.restorePath(target, version, { revalidate: ['rows[1].note'] }))
          .resolves.toEqual({ status: 'restored' })
      })
      expect(form.setFieldValue).toHaveBeenCalledExactlyOnceWith('rows[1].name', 'А')
      expect(form.validateField).toHaveBeenCalledExactlyOnceWith('rows[1].note', 'change')
      expect(form.state.values).toEqual({
        title: 'Правка заголовка',
        rows: [saved.rows[1], { id: 'a', name: 'А', note: 'Соседняя правка' }],
      })
      expect(result.current.comparePath(target, saved)).toEqual({ status: 'unchanged', current: 'А', saved: 'А' })
      expect(result.current.comparePath('title', saved).status).toBe('changed')

      act(() => result.current.undo())
      expect(form.state.values.rows[1]).toEqual({ id: 'a', name: 'Правка А', note: 'Соседняя правка' })
      act(() => result.current.redo())
      expect(form.state.values.rows[1]).toEqual({ id: 'a', name: 'А', note: 'Соседняя правка' })
    } finally {
      unmount()
      vi.useRealTimers()
    }
  })

  it('отклоняет числовой индекс, пропавший или повторяющийся ключ и снимок другой записи', async () => {
    vi.useFakeTimers()
    const saved = { rows: [{ id: 'a', name: 'Первая запись' }] }
    const form = createMockForm(saved)
    const { result, rerender, unmount } = renderHook(
      ({ key }) => useFormHistory(form, { persistKey: key }),
      { initialProps: { key: 'record-one' } },
    )
    try {
      await act(async () => vi.advanceTimersByTimeAsync(1))
      const first = result.current.history[0]
      const beforeSwitch = result.current.restorePath
      const target = { arrayPath: 'rows', keyField: 'id', key: 'a', path: 'name' }
      expect(result.current.comparePath('rows.0.name', saved)).toEqual({ status: 'unavailable' })
      form._setValues({ rows: [{ id: 'b', name: 'Другая строка' }] })
      await expect(beforeSwitch(target, first)).resolves.toEqual({ status: 'unavailable' })
      form._setValues({ rows: [{ id: 'a', name: 'А' }, { id: 'a', name: 'А2' }] })
      await expect(beforeSwitch(target, first)).resolves.toEqual({ status: 'unavailable' })
      expect(result.current.comparePath(target, saved)).toEqual({ status: 'unavailable' })

      form._setValues({ rows: [{ id: 'a', name: 'Вторая запись' }] })
      rerender({ key: 'record-two' })
      await act(async () => vi.advanceTimersByTimeAsync(1))
      await expect(beforeSwitch(target, first)).resolves.toEqual({ status: 'unavailable' })
      await expect(result.current.restorePath(target, first)).resolves.toEqual({ status: 'unavailable' })
      expect(form.setFieldValue).not.toHaveBeenCalled()
      expect(form.state.values.rows[0].name).toBe('Вторая запись')
    } finally {
      unmount()
      vi.useRealTimers()
    }
  })

  it('отказывает для защищённых групп и значений с файлами до сравнения и восстановления', async () => {
    vi.useFakeTimers()
    const saved = {
      title: 'Черновик',
      access: { note: 'Закрытая группа', secret: 'synthetic-secret' },
      upload: { label: 'Файл', file: new File(['synthetic-file'], 'example.txt') },
    }
    const form = createMockForm(saved)
    const { result, unmount } = renderHook(() => useFormHistory(form, { sensitivePaths: ['access.secret'] }))
    try {
      await act(async () => vi.advanceTimersByTimeAsync(1))
      const version = result.current.history[0]
      expect(result.current.comparePath('access.note', saved)).toEqual({ status: 'unavailable' })
      expect(result.current.comparePath('upload', saved)).toEqual({ status: 'unavailable' })
      expect(result.current.comparePath('__proto__', saved)).toEqual({ status: 'unavailable' })
      await expect(result.current.restorePath('access', version)).resolves.toEqual({ status: 'unavailable' })
      await expect(result.current.restorePath('upload', version)).resolves.toEqual({ status: 'unavailable' })
      expect(JSON.stringify(result.current.history)).not.toContain('synthetic-secret')
      expect(form.setFieldValue).not.toHaveBeenCalled()
    } finally {
      unmount()
      vi.useRealTimers()
    }
  })
})
