'use client'

import { useFormI18n } from '@letar/forms-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { resolveSensitiveFieldsOfflineText, SENSITIVE_FIELDS_OFFLINE_CODE } from './offline-sensitive-error'
import type { OfflineSubmitResult, SyncAction, UseOfflineFormOptions, UseOfflineFormResult } from './types'
import { useOfflineStatus } from './use-offline-status'
import { useSyncQueue } from './use-sync-queue'

/**
 * Hook for offline form support with TanStack Form
 *
 * Automatically detects connection status and:
 * - Online: sends data directly
 * - Offline: saves to IndexedDB queue for synchronization
 *
 * @example
 * ```tsx
 * import { useOfflineForm } from '@letar/forms/offline'
 *
 * function ProfileForm({ initialData }) {
 *   const { submit, isOffline, pendingCount, isProcessing } = useOfflineForm({
 *     actionType: 'UPDATE_PROFILE',
 *     onlineSubmit: async (value) => {
 *       const result = await updateProfileAction(value)
 *       return { success: result.success, error: result.error?.formErrors?.[0] }
 *     },
 *     onSuccess: () => toaster.success({ title: 'Saved' }),
 *     onQueued: () => toaster.info({ title: 'Saved locally' }),
 *     onError: (error) => toaster.error({ title: 'Error', description: error }),
 *   })
 *
 *   const form = useAppForm({
 *     defaultValues: initialData,
 *     onSubmit: async ({ value }) => {
 *       await submit(value)
 *     },
 *   })
 *
 *   return (
 *     <form onSubmit={(e) => { e.preventDefault(); form.handleSubmit() }}>
 *       {isOffline && <Badge colorPalette="orange">Offline mode</Badge>}
 *       {pendingCount > 0 && (
 *         <Badge colorPalette="blue">
 *           {isProcessing ? 'Syncing...' : `Pending: ${pendingCount}`}
 *         </Badge>
 *       )}
 *       <form.AppField name="name" children={(field) => <field.TextField label="Name" />} />
 *       <Button type="submit">{isOffline ? 'Save locally' : 'Save'}</Button>
 *     </form>
 *   )
 * }
 * ```
 */
export function useOfflineForm<T extends object>({
  actionType,
  autoSync = true,
  onlineSubmit,
  onSuccess,
  onQueued,
  onError,
  hasSensitiveFields = false,
}: UseOfflineFormOptions<T>): UseOfflineFormResult<T> {
  const isOffline = useOfflineStatus()
  const { addAction, processQueue, queue, isProcessing, queueLength } = useSyncQueue()
  const pendingCount = queue.filter((item) => item.status === 'PENDING' && item.action.type === actionType).length
  const [lastSyncAttempt, setLastSyncAttempt] = useState<number | null>(null)
  const i18n = useFormI18n()

  // Новый inline-обработчик при рендере не должен сам запускать повторную отправку.
  const submitRef = useRef(onlineSubmit)
  useEffect(() => {
    submitRef.current = onlineSubmit
  }, [onlineSubmit])

  /**
   * Form submission with offline support
   */
  const submit = useCallback(
    async (value: T): Promise<OfflineSubmitResult> => {
      // Offline — add to queue
      if (isOffline) {
        // Очередь лежит в IndexedDB открытым текстом: форму с чувствительными полями в неё не кладём
        if (hasSensitiveFields) {
          const error = resolveSensitiveFieldsOfflineText(i18n)
          onError?.(error, SENSITIVE_FIELDS_OFFLINE_CODE)
          return { success: false, error, errorCode: SENSITIVE_FIELDS_OFFLINE_CODE, queued: false }
        }
        try {
          const queueItem = await addAction({
            type: actionType,
            payload: value as Record<string, unknown>,
          })

          onQueued?.()

          return {
            success: true,
            queued: true,
            queueItemId: queueItem.id,
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Error saving to queue'
          onError?.(errorMessage)
          return {
            success: false,
            error: errorMessage,
          }
        }
      }

      // Online — send directly
      try {
        const result = await onlineSubmit(value)

        if (result.success) {
          onSuccess?.()
        } else if (result.error) {
          onError?.(result.error)
        }

        return {
          success: result.success,
          error: result.error,
          queued: false,
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Submission error'
        onError?.(errorMessage)
        return {
          success: false,
          error: errorMessage,
          queued: false,
        }
      }
    },
    [isOffline, hasSensitiveFields, i18n, actionType, addAction, onlineSubmit, onSuccess, onQueued, onError],
  )

  /**
   * Handler for queued actions
   * Called when connection is restored
   */
  const handleQueuedAction = useCallback(
    async (action: SyncAction): Promise<{ success: boolean; error?: string }> => {
      // Process only our action type
      if (action.type !== actionType) {
        return { success: false, error: 'Unexpected action type' }
      }

      setLastSyncAttempt(Date.now())
      return submitRef.current(action.payload as T)
    },
    [actionType],
  )

  // Automatic sync when connection is restored
  useEffect(() => {
    // If online and there are items in queue — try to sync
    if (autoSync && !isOffline && pendingCount > 0) {
      processQueue(handleQueuedAction, actionType)
        .then((results) => {
          const failed = results.filter((r) => !r.success)
          if (failed.length > 0) {
            console.warn(`[OfflineForm] ${failed.length} actions failed to sync`)
          }
        })
    }
  }, [autoSync, actionType, isOffline, pendingCount, processQueue, handleQueuedAction])

  return {
    submit,
    isOffline,
    pendingCount,
    queueLength,
    isProcessing,
    lastSyncAttempt,
  }
}
