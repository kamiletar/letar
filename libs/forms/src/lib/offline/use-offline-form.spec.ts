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

it('сохраняет обработчик всей пачки при смене типа во время запроса', async () => {
  let release!: () => void
  const pause = new Promise<void>((resolve) => {
    release = resolve
  })
  const a = vi.fn(async (_value: object) => {
    await pause
    return { success: true }
  })
  const b = vi.fn(async (_value: object) => ({ success: true }))
  const { result, rerender } = renderHook(({ type }) => ({
    store: useSyncQueue(),
    form: useOfflineForm({ actionType: type, onlineSubmit: type === 'A' ? a : b }),
  }), { initialProps: { type: 'B' } })
  await waitFor(() => expect(result.current.store.isLoading).toBe(false))
  await act(async () => {
    await result.current.store.addAction({ type: 'A', payload: { id: 1 } })
    await result.current.store.addAction({ type: 'A', payload: { id: 2 } })
  })
  rerender({ type: 'A' })
  expect(a).toHaveBeenCalledTimes(1)
  rerender({ type: 'B' })
  await act(async () => {
    release()
  })
  await waitFor(() => expect(result.current.store.queueLength).toBe(0))
  expect(b).not.toHaveBeenCalled()
  expect(a.mock.calls).toEqual([[{ id: 1 }], [{ id: 2 }]])
})
