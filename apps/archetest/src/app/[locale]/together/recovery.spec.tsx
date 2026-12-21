import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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
  sessionStorage.clear()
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
  const role = {
    id: 'test',
    code: '123456',
    kind: 'work',
    expires: room.expires,
    paired: true,
    friend: false,
    profiles: false,
  } as const
  vi.mocked(roomAction).mockResolvedValueOnce({
    status: 'list',
    viewerId: 'viewer',
    rooms: [role],
    contacts: [{ name: '', roles: [role], primaryId: role.id, contactKey: 'peer' }],
    requests: [],
    invitation: null,
  }).mockResolvedValueOnce(room)
  render(wrap(<Together />))
  const contact = await screen.findByRole('button', { name: /Контакт · 123456 Открыть обмен/ })
  // Завершаем открытие комнаты и установку обработчика visibilitychange до имитации обрыва.
  await act(async () => {
    fireEvent.click(contact)
  })
  expect(await screen.findByRole('button', { name: 'Предложить обмен профилями' })).toBeTruthy()
  expect(screen.queryByText('Перейти к вопросам')).toBeNull()
}

it('второй сигнал проверки не отменяет медленный ответ об отзыве', async () => {
  await start()
  const api = vi.mocked(roomAction)
  const response = Promise.withResolvers<{ status: 'unavailable' }>()
  api.mockReturnValueOnce(response.promise).mockResolvedValue(room)
  fireEvent(document, new Event('visibilitychange'))
  fireEvent(document, new Event('visibilitychange'))
  await act(async () => response.resolve({ status: 'unavailable' }))
  expect(screen.queryByText('Обмен профилями')).toBeNull()
  expect(screen.getByText(/Доступ закрыт/)).toBeTruthy()
})

it('после принятия повторяет только открытие комнаты, если связь оборвалась до получения отчёта', async () => {
  const token = 't'.repeat(43)
  sessionStorage.setItem('archetest:together:invite', token)
  const api = vi.mocked(roomAction)
    .mockResolvedValueOnce({
      status: 'list',
      viewerId: 'viewer',
      rooms: [],
      contacts: [],
      requests: [],
      invitation: { kind: 'work', expires: room.expires, workProfiles: true, name: 'Лена' },
    })
    .mockResolvedValueOnce({ status: 'joined', id: room.id })
    .mockRejectedValueOnce(Error('offline'))
    .mockResolvedValueOnce(room)
  render(wrap(<Together />))
  fireEvent.click(await screen.findByRole('button', { name: 'Добавить и сравнить' }))
  await screen.findByRole('alert')
  expect(sessionStorage.getItem('archetest:together:invite')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Проверить доступ' }))
  await screen.findByText('Обмен профилями')
  expect(api.mock.calls.map(([input]) => input.op)).toEqual(['list', 'join', 'open', 'open'])
})

it.each(['same', 'logout', 'account', 'closed', 'role', 'withdraw'] as const)(
  'при обрыве проверяет доступ перед возвратом отчёта — %s',
  async (mode) => {
    await start()
    const api = vi.mocked(roomAction)
    api.mockRejectedValueOnce(new Error('offline'))
    fireEvent(document, new Event('visibilitychange'))
    const retry = await screen.findByRole('button', { name: 'Проверить доступ' })
    expect(screen.queryByText('Обмен профилями')).toBeNull()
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
    if (['same', 'role', 'withdraw'].includes(mode)) {
      expect(screen.getByText('Обмен профилями')).toBeTruthy()
    } else {
      expect(screen.queryByText('Обмен профилями')).toBeNull()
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

it.each([false, true])('после обрыва проверяет запрос профилей без повтора — %s', async (saved) => {
  await start()
  const api = vi.mocked(roomAction)
  api.mockRejectedValueOnce(new Error('offline'))
  click('Предложить обмен профилями')
  const retry = await screen.findByRole('button', { name: 'Проверить доступ' })
  api.mockResolvedValueOnce(saved ? { ...room, report: { ...room.report, workProfiles: 'a' } } : room)
  fireEvent.click(retry)
  expect(await screen.findByRole('button', { name: saved ? 'Отменить запрос' : 'Предложить обмен профилями' }))
    .toBeTruthy()
  expect(api.mock.calls.filter(([req]) => req.op === 'write')).toHaveLength(1)
})
