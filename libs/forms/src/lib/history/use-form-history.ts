'use client'

import { deepEqual } from '@letar/forms-core/utils'
import { useSensitiveFieldRegistry } from '@letar/forms-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormHistoryConfig, HistoryEntry, UseFormHistoryResult } from './types'

function addProtectedKeys(keys: Set<string>, paths: readonly string[]): boolean {
  const previousSize = keys.size
  for (const path of paths) {
    const [key] = path.split(/[.[]/, 1)
    if (key) { keys.add(key) }
  }
  return keys.size !== previousSize
}

function withoutProtectedKeys<T>(values: T, keys: ReadonlySet<string>): T {
  if (!values || typeof values !== 'object' || keys.size === 0) { return values }
  return Object.fromEntries(Object.entries(values).filter(([key]) => !keys.has(key))) as T
}

function readHistory<T>(key: string, keys: ReadonlySet<string>) {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) { return undefined }
    const entries: unknown = JSON.parse(raw)
    if (
      !Array.isArray(entries) || entries.length === 0
      || !entries.every((entry) =>
        entry && typeof entry.values === 'object' && entry.values !== null && Number.isFinite(entry.timestamp)
      )
    ) { return undefined }
    const index = Number(sessionStorage.getItem(`${key}-index`) ?? entries.length - 1)
    return {
      entries: (entries as HistoryEntry<T>[]).map((entry) => ({
        values: withoutProtectedKeys(entry.values, keys),
        timestamp: entry.timestamp,
      })),
      index: Number.isInteger(index) ? Math.min(Math.max(index, 0), entries.length - 1) : entries.length - 1,
    }
  } catch {
    return undefined
  }
}

function createHistoryRecording() {
  let timer: ReturnType<typeof setTimeout> | undefined
  let applying = false
  return {
    protectedKeys: new Set<string>(),
    schedule(record: () => void, delay: number) {
      if (applying) { return }
      clearTimeout(timer)
      timer = setTimeout(record, delay)
    },
    apply(restore: () => void) {
      clearTimeout(timer)
      applying = true
      try {
        restore()
      } finally {
        applying = false
      }
    },
    cancel() {
      clearTimeout(timer)
    },
  }
}

/**
 * useFormHistory — Undo/Redo для форм.
 *
 * Подписывается на изменения TanStack Form store,
 * записывает снапшоты с debounce, поддерживает keyboard shortcuts.
 *
 * @example
 * ```tsx
 * const { undo, redo, canUndo, canRedo } = useFormHistory(form, {
 *   maxHistory: 50,
 *   debounceMs: 500,
 *   keyboard: true,
 * })
 * ```
 */
export function useFormHistory<T>(
  form: {
    state: { values: T }
    // TanStack Store v0.7.x/v0.9.x возвращает bare unsubscribe-функцию, v0.11+ — объект { unsubscribe }
    store: { subscribe: (cb: () => void) => (() => void) | { unsubscribe: () => void } }
    setFieldValue: (field: string, value: unknown) => void
    reset: () => void
  },
  config?: FormHistoryConfig,
): UseFormHistoryResult<T> {
  const {
    maxHistory = 50,
    debounceMs = 500,
    persist = false,
    persistKey = 'form-history',
    keyboard = true,
  } = config ?? {}
  const registry = useSensitiveFieldRegistry()
  const store = form.store
  const session = useMemo(() => ({
    store,
    persist,
    persistKey,
    ...createHistoryRecording(),
  }), [store, persist, persistKey])
  const [state, setState] = useState<{ session: typeof session; entries: HistoryEntry<T>[]; index: number }>()
  const active = state?.session === session ? state : undefined
  const explicitPaths = config?.sensitivePaths
  const history = useMemo(() => {
    if (!active) { return [] }
    if (!explicitPaths?.length) { return active.entries }
    // Учитываем новое исключение с первого рендера, до очистки сохранённых снимков.
    const keys = new Set<string>()
    addProtectedKeys(keys, explicitPaths)
    return active.entries.map((entry) => ({ ...entry, values: withoutProtectedKeys(entry.values, keys) }))
  }, [active, explicitPaths])
  const currentIndex = active?.index ?? 0
  const formRef = useRef(form)
  useEffect(() => {
    formRef.current = form
  }, [form])

  const snapshot = useCallback((): HistoryEntry<T> => ({
    values: structuredClone(withoutProtectedKeys(formRef.current.state.values, session.protectedKeys)),
    timestamp: Date.now(),
  }), [session])

  const protect = useCallback((paths: readonly string[]) => {
    if (!addProtectedKeys(session.protectedKeys, paths)) { return }
    setState((previous) =>
      previous?.session === session
        ? {
          ...previous,
          entries: previous.entries.map((entry) => ({
            ...entry,
            values: withoutProtectedKeys(entry.values, session.protectedKeys),
          })),
        }
        : previous
    )
  }, [session])

  useEffect(() => {
    // Сохраняем новое исключение и очищаем существующие снимки после изменения конфигурации.
    // oxlint-disable-next-line react/set-state-in-effect
    if (explicitPaths) { protect(explicitPaths) }
  }, [explicitPaths, protect])

  useEffect(() => {
    const updateRegisteredPaths = () => {
      if (registry) { protect(registry.getSnapshot()) }
    }
    const unsubscribe = registry?.subscribe(updateRegisteredPaths)
    // Дочерние поля регистрируют защищённые пути в эффектах. Читаем хранилище
    // и создаём первый снимок после их регистрации и после гидратации.
    const initialize = setTimeout(() => {
      updateRegisteredPaths()
      const restored = session.persist ? readHistory<T>(session.persistKey, session.protectedKeys) : undefined
      setState({ session, ...(restored ?? { entries: [snapshot()], index: 0 }) })
    }, 0)
    return () => {
      clearTimeout(initialize)
      unsubscribe?.()
    }
  }, [protect, registry, session, snapshot])

  useEffect(() => {
    if (!state || state.session !== session || !session.persist) { return }
    // Реестр мог измениться между рендером и эффектом записи.
    if (registry) { addProtectedKeys(session.protectedKeys, registry.getSnapshot()) }
    try {
      const entries = state.entries.map((entry) => ({
        ...entry,
        values: withoutProtectedKeys(entry.values, session.protectedKeys),
      }))
      sessionStorage.setItem(session.persistKey, JSON.stringify(entries))
      sessionStorage.setItem(`${session.persistKey}-index`, String(state.index))
    } catch {
      /* Запись истории в памяти доступна и при ошибке хранилища. */
    }
  }, [registry, session, state])

  const ready = active !== undefined
  useEffect(() => {
    if (!ready) { return }
    const subscription = session.store.subscribe(() => {
      session.schedule(() => {
        if (registry) { protect(registry.getSnapshot()) }
        const entry = snapshot()
        setState((previous) => {
          if (previous?.session !== session) { return previous }
          if (deepEqual(previous.entries[previous.index]?.values, entry.values)) { return previous }
          const entries = [...previous.entries.slice(0, previous.index + 1), entry].slice(-Math.max(1, maxHistory))
          return { session, entries, index: entries.length - 1 }
        })
      }, debounceMs)
    })
    return () => {
      session.cancel()
      if (typeof subscription === 'function') { subscription() }
      else { subscription.unsubscribe() }
    }
  }, [ready, session, debounceMs, maxHistory, registry, protect, snapshot])

  const moveTo = useCallback((index: number) => {
    const entry = history[index]
    if (!entry) { return }
    if (registry) { protect(registry.getSnapshot()) }
    session.apply(() => {
      const values = withoutProtectedKeys(entry.values, session.protectedKeys) as Record<string, unknown>
      for (const [key, value] of Object.entries(values)) {
        form.setFieldValue(key, value)
      }
    })
    setState((previous) => previous?.session === session ? { ...previous, index } : previous)
  }, [form, history, protect, registry, session])

  const undo = useCallback(() => moveTo(currentIndex - 1), [currentIndex, moveTo])
  const redo = useCallback(() => moveTo(currentIndex + 1), [currentIndex, moveTo])
  const clear = useCallback(() => {
    if (!ready) { return }
    if (registry) { protect(registry.getSnapshot()) }
    session.cancel()
    setState({ session, entries: [snapshot()], index: 0 })
  }, [protect, ready, registry, session, snapshot])

  // Keyboard shortcuts
  useEffect(() => {
    if (!keyboard || typeof window === 'undefined') {
      return
    }

    const handler = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey
      if (!isCtrl) {
        return
      }

      if (e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if ((e.key === 'z' && e.shiftKey) || e.key === 'y') {
        e.preventDefault()
        redo()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [keyboard, undo, redo])

  return {
    undo,
    redo,
    canUndo: currentIndex > 0,
    canRedo: currentIndex < history.length - 1,
    currentIndex,
    historyLength: history.length,
    clear,
    history,
  }
}
