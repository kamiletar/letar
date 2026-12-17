import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { createState, project } from './model'
import { Practice } from './practice'
import { type Room, roomAction } from './room.action'
import { Together } from './together'

vi.mock('./room.action', () => ({ roomAction: vi.fn() }))
vi.mock('@/i18n/navigation', () => ({ Link: ({ children }: { children: ReactNode }) => <span>{children}</span> }))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})
function wrap(children: ReactNode) {
  return (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={{}}>{children}</NextIntlClientProvider>
    </ChakraProvider>
  )
}
const room: Room = {
  id: 'test',
  status: 'room',
  viewerId: 'viewer',
  revision: 1,
  paired: true,
  host: true,
  expires: 2000000000000,
  canStart: true,
  canReview: false,
  report: project(createState('work', '123456'), 'a'),
}
const sheet = { traits: [], answers: Array(11).fill(1), guesses: null }
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

async function start() {
  vi.stubGlobal('requestAnimationFrame', vi.fn())
  const role = { id: 'test', code: '123456', kind: 'work', expires: room.expires, paired: true, friend: false } as const
  vi.mocked(roomAction).mockResolvedValueOnce({
    status: 'list',
    viewerId: 'viewer',
    traits: [],
    rooms: [role],
    contacts: [{ name: '', roles: [role] }],
    requests: [],
    invitation: null,
  }).mockResolvedValueOnce(room)
  render(wrap(<Together />))
  fireEvent.click(await screen.findByRole('button', { name: 'Коллега' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Перейти к вопросам' }))
  const option = document.querySelector('button[aria-pressed]')!
  fireEvent.click(option)
  click('Дальше')
  expect(screen.getByText(/2 \/ 11/)).toBeTruthy()
}

it.each(['same', 'logout', 'account', 'closed', 'role', 'withdraw'] as const)(
  'при обрыве проверяет доступ перед возвратом черновика — %s',
  async (mode) => {
    await start()
    const api = vi.mocked(roomAction)
    api.mockRejectedValueOnce(new Error('offline'))
    fireEvent(document, new Event('visibilitychange'))
    const retry = await screen.findByRole('button', { name: 'Проверить доступ' })
    expect(screen.queryByText(/2 \/ 11/)).toBeNull()
    api.mockResolvedValueOnce(
      mode === 'logout'
        ? { status: 'login' }
        : mode === 'account'
        ? { ...room, viewerId: 'another' }
        : mode === 'closed'
        ? { status: 'unavailable' }
        : mode === 'role'
        ? { ...room, host: false }
        : mode === 'withdraw'
        ? { ...room, report: { ...room.report, generation: 1 } }
        : room,
    )
    fireEvent.click(retry)
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Проверить доступ' })).toBeNull())
    if (mode === 'same') {
      expect(screen.getByText(/2 \/ 11/)).toBeTruthy()
      click('Назад')
      expect(document.querySelector('button[aria-pressed="true"]')).toBeTruthy()
    } else {
      expect(screen.queryByText(/2 \/ 11/)).toBeNull()
    }
  },
)

it('сохраняет правку при втором согласии и отправляет её только по явной команде', async () => {
  const move = vi.fn().mockResolvedValue(true)
  const report = {
    ...room.report,
    ready: true,
    mine: sheet,
    other: sheet,
    agreed: true,
    plan: { index: 5, text: 'Первая версия', until: null },
  }
  const initial = { ...room, report }
  const view = render(wrap(<Practice room={initial} move={move} busy={false} index={5} />))
  click('Сформулировать по-своему')
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Новый вариант' } })
  const accepted = {
    ...initial,
    revision: 2,
    report: { ...report, partnerAgreed: true, plan: { ...report.plan, until: Date.now() + 10000 } },
  }
  view.rerender(wrap(<Practice room={accepted} move={move} busy={false} index={5} />))
  expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Новый вариант')
  expect(screen.getByText(/Первая версия/)).toBeTruthy()
  expect(move).not.toHaveBeenCalled()
  click('Предложить этот вариант')
  await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
  expect(move).toHaveBeenCalledWith({ type: 'propose', index: 5, text: 'Новый вариант' })
})

it.each([false, true])('после обрыва при отправке проверяет, сохранился ли лист — %s', async (saved) => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  await start()
  for (let n = 1; n < 11; n++) { click('Пропустить') }
  fireEvent.click(screen.getByRole('checkbox'))
  const api = vi.mocked(roomAction)
  api.mockRejectedValueOnce(new Error('offline'))
  click('Подтвердить обмен')
  const retry = await screen.findByRole('button', { name: 'Проверить доступ' })
  api.mockResolvedValueOnce(saved ? { ...room, report: { ...room.report, mine: sheet, ready: true } } : room)
  fireEvent.click(retry)
  if (saved) {
    expect(await screen.findByText('Ждём второго согласия')).toBeTruthy()
  } else {
    expect((await screen.findByRole('checkbox') as HTMLInputElement).checked).toBe(false)
    expect((screen.getByRole('button', { name: 'Подтвердить обмен' }) as HTMLButtonElement).disabled).toBe(true)
  }
  expect(api.mock.calls.filter(([req]) => req.op === 'write')).toHaveLength(1)
})
