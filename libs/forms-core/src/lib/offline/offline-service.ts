/**
 * Offline functionality service
 *
 * Business logic:
 * - Online/offline status detection
 * - Sync action queue in IndexedDB
 */

import type { ProcessQueueResult, SyncAction, SyncActionHandler, SyncQueueItem, SyncQueueStore } from './types'

// ============================================
// LAZY IMPORT IDB-KEYVAL
// ============================================

/**
 * Check that we are in a browser with IndexedDB support
 */
function canUseIDB(): boolean {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined'
}

/**
 * Lazy import of idb-keyval to avoid SSR issues
 * Cache the promise to prevent repeated imports
 */
let idbModule: typeof import('idb-keyval') | null = null
async function getIDB(): Promise<typeof import('idb-keyval') | null> {
  if (!canUseIDB()) {
    return null
  }
  if (!idbModule) {
    idbModule = await import('idb-keyval')
  }
  return idbModule
}

// ============================================
// CONSTANTS
// ============================================

const DEFAULT_SYNC_QUEUE_STORAGE_KEY = 'letar-form-sync-queue'
// Старый ключ (до ренейма lena→letar) — используется для однократной миграции данных
const LEGACY_SYNC_QUEUE_STORAGE_KEY = 'lena-form-sync-queue'

// ============================================
// CONNECTION STATUS
// ============================================

/**
 * Get current offline status
 * @returns true if offline, false if online
 */
export function getOfflineStatus(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }
  return !navigator.onLine
}

/**
 * Subscribe to connection status changes
 * @param callback - function called when status changes
 * @returns unsubscribe function
 */
export function subscribeToStatusChanges(callback: (isOffline: boolean) => void): () => void {
  if (typeof window === 'undefined') {
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    return () => {}
  }

  const handleOnline = () => callback(false)
  const handleOffline = () => callback(true)

  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)

  return () => {
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
  }
}

// ============================================
// SYNC QUEUE
// ============================================

/**
 * Generate unique ID
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Get queue from IndexedDB
 */
export async function getQueueFromStorage(storageKey?: string): Promise<SyncQueueItem[]> {
  try {
    const idb = await getIDB()
    if (!idb) {
      return []
    }
    const key = storageKey ?? DEFAULT_SYNC_QUEUE_STORAGE_KEY
    const stored = await idb.get<SyncQueueItem[]>(key)
    if (stored !== undefined) {
      return stored
    }

    // Однократная миграция: переносим данные из старого ключа lena→letar
    if (!storageKey) {
      const legacy = await idb.get<SyncQueueItem[]>(LEGACY_SYNC_QUEUE_STORAGE_KEY)
      if (legacy && legacy.length > 0) {
        await idb.set(key, legacy)
        await idb.del(LEGACY_SYNC_QUEUE_STORAGE_KEY)
        return legacy
      }
    }

    return []
  } catch (error) {
    console.error('[OfflineService] Error loading queue from IndexedDB:', error)
    return []
  }
}

/**
 * Save queue to IndexedDB
 */
async function saveQueueToStorage(queue: SyncQueueItem[], storageKey?: string): Promise<void> {
  try {
    const idb = await getIDB()
    if (!idb) {
      return
    }
    const key = storageKey ?? DEFAULT_SYNC_QUEUE_STORAGE_KEY
    await idb.set(key, queue)
  } catch (error) {
    console.error('[OfflineService] Error saving queue to IndexedDB:', error)
  }
}

/**
 * Add action to queue
 */
export async function addToQueue(action: SyncAction, storageKey?: string): Promise<SyncQueueItem> {
  const queue = await getQueueFromStorage(storageKey)

  const item: SyncQueueItem = {
    id: generateId(),
    action,
    createdAt: Date.now(),
    attempts: 0,
    maxAttempts: 3,
    status: 'PENDING',
  }

  queue.push(item)
  await saveQueueToStorage(queue, storageKey)

  return item
}

/**
 * Remove item from queue
 */
export async function removeFromQueue(id: string, storageKey?: string): Promise<boolean> {
  const queue = await getQueueFromStorage(storageKey)
  const index = queue.findIndex((item) => item.id === id)

  if (index === -1) {
    return false
  }

  queue.splice(index, 1)
  await saveQueueToStorage(queue, storageKey)

  return true
}

/**
 * Process one queue item
 */
export async function processQueueItem(item: SyncQueueItem, handler: SyncActionHandler): Promise<ProcessQueueResult> {
  try {
    const result = await handler(item.action)

    if (result.success) {
      return {
        success: true,
        item: { ...item, status: 'SYNCED' as const },
      }
    }

    // Unsuccessful result without exception
    const updatedItem: SyncQueueItem = {
      ...item,
      attempts: item.attempts + 1,
      status: item.attempts + 1 >= item.maxAttempts ? 'FAILED' : 'PENDING',
      error: result.error,
    }

    return {
      success: false,
      item: updatedItem,
      error: result.error,
    }
  } catch (error) {
    // Exception during execution
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const updatedItem: SyncQueueItem = {
      ...item,
      attempts: item.attempts + 1,
      status: item.attempts + 1 >= item.maxAttempts ? 'FAILED' : 'PENDING',
      error: errorMessage,
    }

    return {
      success: false,
      item: updatedItem,
      error: errorMessage,
    }
  }
}

/**
 * Clear queue
 */
export async function clearQueue(storageKey?: string): Promise<void> {
  try {
    const idb = await getIDB()
    if (!idb) {
      return
    }
    const key = storageKey ?? DEFAULT_SYNC_QUEUE_STORAGE_KEY
    await idb.del(key)
  } catch (error) {
    console.error('[OfflineService] Error clearing queue from IndexedDB:', error)
  }
}

/**
 * Create sync queue store
 */
export function createSyncQueueStore(storageKey?: string): SyncQueueStore {
  let queue: SyncQueueItem[] = []
  const listeners = new Set<() => void>()
  const key = storageKey ?? DEFAULT_SYNC_QUEUE_STORAGE_KEY

  // Запись затрагивает весь массив IndexedDB. Упорядочиваем изменения одного хранилища,
  // но не блокируем добавление задач на время сетевого запроса.
  let writes = Promise.resolve()
  const mutate = <T>(operation: () => Promise<T>) => {
    const result = writes.then(operation)
    writes = result.then(() => undefined, () => undefined)
    return result
  }
  const inFlight = new Set<string>()

  const notifyListeners = () => {
    listeners.forEach((listener) => listener())
  }

  return {
    getQueue: () => queue,

    getQueueLength: () => queue.length,

    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    initialize: () =>
      mutate(async () => {
        queue = await getQueueFromStorage(key)
        notifyListeners()
      }),

    add: (action: SyncAction) =>
      mutate(async () => {
        const item = await addToQueue(action, key)
        // Новая ссылка на массив обязательна: useSyncExternalStore сравнивает снапшоты через
        // Object.is, а notifyListeners() лишь просит React перечитать getSnapshot() — мутация
        // "на месте" (push) вернула бы ту же ссылку, и React решил бы, что ничего не изменилось.
        queue = [...queue, item]
        notifyListeners()
        return item
      }),

    remove: (id: string) =>
      mutate(async () => {
        const result = await removeFromQueue(id, key)
        if (result) {
          queue = queue.filter((item) => item.id !== id)
          notifyListeners()
        }
        return result
      }),

    processAll: async (handler: SyncActionHandler, actionType) => {
      const results: ProcessQueueResult[] = []
      const batch = queue.filter((item) =>
        item.status === 'PENDING'
        && (actionType === undefined || item.action.type === actionType)
        && !inFlight.has(item.id)
      )
      // Резервируем всю выборку до первого await, включая случай двух одинаковых форм.
      for (const item of batch) { inFlight.add(item.id) }
      try {
        for (const item of batch) {
          if (!queue.some((q) => q.id === item.id)) { continue }
          const result = await processQueueItem(item, handler)
          results.push(result)
          await mutate(async () => {
            if (!queue.some((q) => q.id === item.id) || !result.item) { return }
            const updated = result.item
            if (result.success) {
              await removeFromQueue(item.id, key)
              queue = queue.filter((q) => q.id !== item.id)
            } else {
              const stored = await getQueueFromStorage(key)
              if (stored.some((q) => q.id === item.id)) {
                await saveQueueToStorage(stored.map((q) => q.id === item.id ? updated : q), key)
              }
              queue = queue.map((q) => q.id === item.id ? updated : q)
            }
          })
        }
      } finally {
        for (const item of batch) { inFlight.delete(item.id) }
        if (results.length) { notifyListeners() }
      }
      return results
    },
  }
}
