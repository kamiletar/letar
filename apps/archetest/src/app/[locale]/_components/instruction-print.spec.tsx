import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { instructionAction } from '../_actions/instruction.action'
import type { InstructionResponse } from '../_lib/instruction-store'
import { InstructionPrint } from './instruction-print'

vi.mock('../_actions/instruction.action', () => ({ instructionAction: vi.fn() }))
const read = vi.mocked(instructionAction)
const props = { owner: 'private-owner', roomId: 'private-room', publicationId: 'private-id', ru: true }
const answer = (lines: string[]): InstructionResponse => ({
  status: 'read',
  publication: { id: props.publicationId, lines: ['private-incoming'] },
  outgoing: { id: props.publicationId, lines },
})
const sheet = () => document.querySelector('body > [data-instruction-print]')

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  read.mockReset()
  document.title = ''
})

it.each([true, false])('печатает только свежий исходящий текст и очищает лист при отмене (ru=%s)', async (ru) => {
  const lines = ru ? ['Первая строка', '<a>Вторая</a>'] : Array.from({ length: 6 }, (_, i) => i + 'a'.repeat(599))
  read.mockResolvedValueOnce(answer(lines)).mockResolvedValueOnce(answer(['Повтор']))
  document.title = 'private-title'
  const print = vi.spyOn(window, 'print').mockImplementation(() => {
    window.dispatchEvent(new Event('beforeprint'))
    window.dispatchEvent(new Event('beforeprint'))
  })
  render(<InstructionPrint {...props} ru={ru} />)
  const button = screen.getByRole('button', { name: ru ? 'Печать / PDF' : 'Print / PDF' })
  expect(button).toHaveAccessibleDescription(ru ? /копи/ : /copies/)
  for (const expected of [lines, ['Повтор']]) {
    fireEvent.click(button)
    await waitFor(() => expect(sheet()).toBeTruthy())
    expect(read).toHaveBeenLastCalledWith({ op: 'read', viewer: props.owner, roomId: props.roomId })
    expect(document.title).toBe('Archetest-Guide')
    expect(Array.from(sheet()!.children, (p) => p.textContent)).toEqual(expected)
    expect(sheet()!.outerHTML).not.toMatch(/private|<a>/)
    act(() => {
      window.dispatchEvent(new Event('afterprint'))
    })
    expect(sheet()).toBeNull()
    expect(document.title).toBe('private-title')
  }
  expect(read).toHaveBeenCalledTimes(2)
  expect(print).toHaveBeenCalledTimes(2)
})

it('при отзыве, замене, пустом выборе и ошибке чтения не печатает даже доступный входящий текст', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {})
  render(<InstructionPrint {...props} />)
  const publication = { id: props.publicationId, lines: ['private-incoming'] }
  read.mockResolvedValueOnce({ status: 'read', publication, outgoing: null })
    .mockResolvedValueOnce({ status: 'read', publication, outgoing: { id: 'other', lines: ['Замена'] } })
    .mockResolvedValueOnce(answer([]))
    .mockResolvedValueOnce(answer(['  ']))
    .mockResolvedValueOnce({ status: 'changedAccount', success: false, error: 'changedAccount' })
    .mockRejectedValueOnce(new Error('private-error'))
  for (let i = 0; i < 6; i++) {
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/не удалось|недоступ/i))
    expect(sheet()).toBeNull()
    expect(document.body.textContent).not.toContain('private')
  }
  expect(read).toHaveBeenCalledTimes(6)
  expect(print).not.toHaveBeenCalled()
})

it('игнорирует запоздалый ответ после смены адресата и убирает лист при размонтировании', async () => {
  const first = Promise.withResolvers<InstructionResponse>()
  read.mockReturnValueOnce(first.promise).mockResolvedValueOnce(answer(['Выбранный текст']))
  const print = vi.spyOn(window, 'print').mockImplementation(() => {
    window.dispatchEvent(new Event('beforeprint'))
  })
  const view = render(<InstructionPrint {...props} />)
  fireEvent.click(screen.getByRole('button'))
  expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true')
  view.rerender(<InstructionPrint {...props} roomId="other-room" />)
  fireEvent.click(screen.getByRole('button'))
  await waitFor(() => expect(print).toHaveBeenCalledOnce())
  await act(async () => {
    first.resolve(answer(['private-obsolete']))
  })
  expect(print).toHaveBeenCalledOnce()
  expect(sheet()?.textContent).toBe('Выбранный текст')
  view.unmount()
  expect(sheet()).toBeNull()
  expect(document.title).toBe('')
})

it('не открывает диалог после закрытия списка и разрешает повтор после блокировки печати', async () => {
  const first = Promise.withResolvers<InstructionResponse>()
  read.mockReturnValueOnce(first.promise).mockResolvedValue(answer(['Только текст']))
  const print = vi.spyOn(window, 'print').mockImplementationOnce(() => {
    throw new Error('blocked')
  })
    .mockImplementation(() => {
      window.dispatchEvent(new Event('beforeprint'))
      window.dispatchEvent(new Event('afterprint'))
    })
  render(
    <details open>
      <summary>Выдачи</summary>
      <InstructionPrint {...props} />
    </details>,
  )
  const button = screen.getByRole('button', { name: 'Печать / PDF' })
  const list = button.closest('details')!
  fireEvent.click(button)
  fireEvent.click(button)
  list.open = false
  await act(async () => {
    first.resolve(answer(['Отменено']))
  })
  expect(read).toHaveBeenCalledOnce()
  expect(print).not.toHaveBeenCalled()
  list.open = true
  fireEvent.click(button)
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/не удалось/i))
  expect(document.title).toBe('')
  expect(sheet()).toBeNull()
  fireEvent.click(button)
  await waitFor(() => expect(print).toHaveBeenCalledTimes(2))
  expect(sheet()).toBeNull()
  expect(button).toHaveAttribute('aria-busy', 'false')
})
