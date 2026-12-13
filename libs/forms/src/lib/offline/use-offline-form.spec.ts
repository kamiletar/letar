import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { useOfflineForm } from './use-offline-form'
import { useSyncQueue } from './use-sync-queue'

vi.mock('./use-offline-status', () => ({ useOfflineStatus: () => false }))
vi.mock('@letar/forms-react', () => ({ useFormI18n: () => ({}) }))

it('ждёт нужную форму и не повторяет неудачную попытку при рендере', async () => {
  const send = vi.fn().mockResolvedValueOnce({ success: false }).mockResolvedValue({ success: true })
  const { result, rerender } = renderHook(({ type, enabled }) => ({
    store: useSyncQueue(),
    form: useOfflineForm({
      actionType: type,
      autoSync: enabled,
      onlineSubmit: async (value) => send(value),
    }),
  }), { initialProps: { type: 'FORM_SUBMIT', enabled: false } })
  await waitFor(() => expect(result.current.store.isLoading).toBe(false))
  await act(async () => {
    await result.current.store.addAction({ type: 'FORM_SUBMIT', payload: { id: 1 } })
  })
  expect(send).not.toHaveBeenCalled()
  rerender({ type: 'B', enabled: true })
  expect(result.current.form.pendingCount).toBe(0)
  expect(result.current.form.lastSyncAttempt).toBeNull()
  expect(send).not.toHaveBeenCalled()
  rerender({ type: 'FORM_SUBMIT', enabled: true })
  await waitFor(() => expect(result.current.store.queue[0]?.attempts).toBe(1))
  rerender({ type: 'FORM_SUBMIT', enabled: true })
  expect(send).toHaveBeenCalledTimes(1)
  rerender({ type: 'FORM_SUBMIT', enabled: false })
  rerender({ type: 'FORM_SUBMIT', enabled: true })
  await waitFor(() => expect(result.current.store.queueLength).toBe(0))
  expect(send).toHaveBeenCalledTimes(2)
})
