/** Конфигурация useFormHistory */
export interface FormHistoryConfig {
  /** Максимальное количество записей в истории (по умолчанию 50) */
  maxHistory?: number
  /** Debounce в мс перед записью в историю (по умолчанию 500) */
  debounceMs?: number
  /** Сохранять историю в sessionStorage (по умолчанию false) */
  persist?: boolean
  /** Ключ для sessionStorage (по умолчанию 'form-history') */
  persistKey?: string
  /** Пути, чьи верхние поля исключаются из истории и отмены. Поддерживаются пути элементов массивов. */
  sensitivePaths?: readonly string[]
  /** Включить keyboard shortcuts Ctrl+Z/Ctrl+Y (по умолчанию true) */
  keyboard?: boolean
}

/** Запись в истории формы */
export interface HistoryEntry<T = unknown> {
  /** Состояние формы на момент записи */
  values: T
  /** Таймстамп записи */
  timestamp: number
}

/** Поле по пути без индексов или строка массива по стабильному ключу в обеих версиях. */
export type FormHistoryTarget = string | {
  arrayPath: string
  keyField: string
  key: string | number
  /** Путь поля внутри строки. Без пути восстанавливается строка целиком. */
  path?: string
}

export type FormHistoryComparison =
  | { status: 'changed' | 'unchanged'; current: unknown; saved: unknown }
  | { status: 'unavailable' }

export type FormHistoryRestoreResult = { status: 'restored' | 'unchanged' | 'unavailable' }

export interface FormHistoryRestoreOptions {
  /** Пути зависимых полей, для которых нужно повторить onChange-валидацию. */
  revalidate?: readonly string[]
}

/** Результат хука useFormHistory */
export interface UseFormHistoryResult<T = unknown> {
  /** Отменить последнее действие */
  undo: () => void
  /** Повторить отменённое действие */
  redo: () => void
  /** Можно ли отменить */
  canUndo: boolean
  /** Можно ли повторить */
  canRedo: boolean
  /** Текущий индекс в истории */
  currentIndex: number
  /** Общее количество записей */
  historyLength: number
  /** Очистить историю */
  clear: () => void
  /** Полная история (для отладки) */
  history: HistoryEntry<T>[]
  /** Сравнить выбранный путь с эталоном последнего успешного сохранения. */
  comparePath: (target: FormHistoryTarget, saved: T) => FormHistoryComparison
  /** Восстановить выбранный путь из записи текущей истории. */
  restorePath: (
    target: FormHistoryTarget,
    entry: HistoryEntry<T>,
    options?: FormHistoryRestoreOptions,
  ) => Promise<FormHistoryRestoreResult>
}
