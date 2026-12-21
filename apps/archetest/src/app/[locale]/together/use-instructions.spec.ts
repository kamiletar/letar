import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { instructionRequest } from '../_components/instruction-history'
import type { InstructionResponse } from '../_lib/instruction-store'
import type { Kind } from './model'
import { useInstructions } from './use-instructions'

vi.mock('../_components/instruction-history', () => ({ instructionRequest: vi.fn() }))
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})
const visible: InstructionResponse = {
  status: 'read',
  publication: { id: 'v1', lines: ['Текст первой темы'] },
  outgoing: null,
}
const context = { viewer: 'member', roomId: 'room', revision: 1 }
it('после A → B → A ожидает новую проверку и отбрасывает опоздавшие ответы после отзыва', async () => {
  const slow = Promise.withResolvers<InstructionResponse>()
  const last = Promise.withResolvers<InstructionResponse>()
  vi.mocked(instructionRequest).mockResolvedValueOnce(visible).mockReturnValueOnce(slow.promise).mockReturnValueOnce(
    last.promise,
  )
  const { result, rerender } = renderHook((kind: Kind) => useInstructions(context, kind), {
    initialProps: 'friends' as Kind,
  })
  await waitFor(() => expect(result.current.shared).toEqual(visible))
  rerender('work')
  rerender('friends')
  expect(result.current.shared).toBeUndefined()
  await act(async () => last.resolve({ status: 'read', publication: null, outgoing: null }))
  await act(async () => slow.resolve(visible))
  expect(result.current.shared).toBeUndefined()
})
it('потеря сети стирает текст и согласие даже при запросе в пути', async () => {
  const delayed = Promise.withResolvers<InstructionResponse>()
  vi.mocked(instructionRequest).mockResolvedValueOnce(visible).mockReturnValueOnce(delayed.promise)
  const { result } = renderHook(() => useInstructions(context, 'couple'))
  await waitFor(() => expect(result.current.shared).toBeTruthy())
  act(() => result.current.onAgree(true))
  act(() => {
    window.dispatchEvent(new Event('offline'))
  })
  await act(async () => delayed.resolve({ status: 'agreed', plan: { mine: true, theirs: true } }))
  expect(result.current.shared).toBeUndefined()
  expect(instructionRequest).toHaveBeenCalledTimes(2)
})
