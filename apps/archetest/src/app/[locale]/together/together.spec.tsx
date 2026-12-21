import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { roomAction } from './room.action'
import { Together } from './together'

vi.mock('./room.action', () => ({ roomAction: vi.fn() }))
vi.mock('@/i18n/navigation', () => ({ Link: ({ children }: { children: ReactNode }) => <span>{children}</span> }))
afterEach(() => {
  cleanup()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
  vi.restoreAllMocks()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

it('объясняет права старого приглашения и повторно обрабатывает приглашение в той же вкладке', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const token = 'a'.repeat(43)
  const href = '/together#join=' + token
  history.replaceState(null, '', href)
  vi.mocked(roomAction).mockResolvedValue({
    status: 'list',
    viewerId: 'viewer',
    rooms: [],
    contacts: [],
    requests: [],
    invitation: { kind: 'work', expires: Date.now() + 100000 },
  })
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={{}}>
        <Together />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  expect(await screen.findByText('Приглашение · Коллеги')).toBeTruthy()
  expect(screen.getByText(/Доступ к профилям можно открыть после присоединения/)).toBeTruthy()
  expect(screen.queryByText(/откроется прежний отчёт/)).toBeNull()
  expect(location.hash).toBe('')
  fireEvent.click(screen.getByRole('button', { name: 'Отклонить' }))
  expect(sessionStorage.getItem('archetest:together:invite')).toBeNull()
  expect(screen.getByRole('button', { name: 'Пригласить' })).toBeTruthy()
  history.replaceState({ __NA: true }, '', href)
  fireEvent(window, new PopStateEvent('popstate'))
  expect(location.hash).toBe('')
  expect(history.state).toBeNull()
  fireEvent(window, new Event('hashchange'))
  expect(await screen.findByText('Приглашение · Коллеги')).toBeTruthy()
  expect(vi.mocked(roomAction).mock.calls).toEqual([[{ op: 'list', token }], [{ op: 'list', token }]])
})

const work = {
  id: 'old',
  code: '654321',
  kind: 'work',
  expires: 2000000000000,
  paired: true,
  friend: false,
  profiles: false,
} as const
const live = { ...work, id: 'active', kind: 'friends', friend: true, profiles: true } as const
const mark = { name: 'Марк', roles: [work, live], primaryId: live.id, contactKey: 'peer' }
const list = {
  status: 'list' as const,
  viewerId: 'viewer',
  rooms: [work, live],
  contacts: [mark],
  requests: [],
  invitation: null,
}
function show() {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  HTMLDialogElement.prototype.showModal = function() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function() {
    this.open = false
  }
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={{}}>
        <Together />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
}
it('открывает по имени основной обмен, даже когда первый отчёт исторический', async () => {
  vi.mocked(roomAction).mockResolvedValueOnce(list).mockResolvedValueOnce({ status: 'unavailable' })
  show()
  fireEvent.click(await screen.findByRole('button', { name: 'Марк Сравнить профили' }))
  expect(roomAction).toHaveBeenLastCalledWith({ op: 'open', id: live.id, viewer: list.viewerId })
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.queryByText('Марк')).toBeNull()
})

it('отправляет метки только от текущего зрителя и скрывает их при смене аккаунта', async () => {
  vi.mocked(roomAction).mockResolvedValueOnce(list).mockResolvedValueOnce({ status: 'labelsSaved' })
    .mockResolvedValueOnce({ status: 'changedAccount' })
  show()
  const edit = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Действия · Марк' }))
    fireEvent.click(screen.getByRole('button', { name: 'Мои метки' }))
    fireEvent.click(screen.getByRole('button', { name: 'Друг' }))
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  }
  await edit()
  expect(await screen.findByText('Друг', { selector: '.contact-labels' })).toBeTruthy()
  expect(roomAction).toHaveBeenLastCalledWith({ op: 'labels', id: live.id, labels: ['friend'], viewer: list.viewerId })
  await edit()
  expect(await screen.findByRole('alert')).toHaveTextContent('Аккаунт изменился')
  expect(roomAction).toHaveBeenLastCalledWith({ op: 'labels', id: live.id, labels: [], viewer: list.viewerId })
  expect(screen.queryByText('Друг')).toBeNull()
  expect(screen.queryByText('Марк')).toBeNull()
})

it('отправляет приглашение за два шага без выбора роли и обновляет список после принятия', async () => {
  const token = 'a'.repeat(43)
  const pending = { ...live, paired: false, friend: false, profiles: false, inviteFriend: true as const }
  const empty = { ...list, rooms: [], contacts: [] }
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  vi.mocked(roomAction).mockResolvedValueOnce(empty).mockResolvedValueOnce({ status: 'created', id: pending.id, token })
    .mockResolvedValueOnce({ ...empty, rooms: [pending] }).mockResolvedValue(list)
  show()
  fireEvent.click(await screen.findByRole('button', { name: 'Пригласить' }))
  expect(screen.queryByText('Ваши отношения')).toBeNull()
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(dialog.getByRole('button', { name: 'Поделиться ссылкой' }))
  expect(await screen.findByText('Ссылка скопирована')).toBeTruthy()
  expect(writeText).toHaveBeenCalledWith(location.origin + location.pathname + '#join=' + token)
  expect(roomAction).toHaveBeenCalledWith({ op: 'invite', access: 'ongoing', viewer: list.viewerId })
  await screen.findByText('Личная ссылка')
  fireEvent(document, new Event('visibilitychange'))
  expect(await screen.findByText('Марк')).toBeTruthy()
  expect(screen.queryByText('Личная ссылка')).toBeNull()
})

it('оставляет прежний отчёт в меню и запрашивает удаление всех обменов за одно подтверждение', async () => {
  const api = vi.mocked(roomAction).mockResolvedValue(list)
  show()
  fireEvent.click(await screen.findByRole('button', { name: 'Действия · Марк' }))
  expect(await screen.findByRole('button', { name: /Коллеги · 654321/ })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Удалить контакт' }))
  expect(screen.getByText(/истори/)).toBeTruthy()
  api.mockResolvedValueOnce({ status: 'closed' }).mockResolvedValue({ ...list, rooms: [], contacts: [] })
  fireEvent.click(screen.getByRole('button', { name: 'Удалить для обоих' }))
  await waitFor(() => expect(screen.queryByText('Марк')).toBeNull())
  expect(api).toHaveBeenCalledWith({ op: 'removeContact', id: live.id, viewer: list.viewerId })
})

it('передаёт срок при принятии и очищает приглашение при смене аккаунта', async () => {
  const token = 'b'.repeat(43)
  sessionStorage.setItem('archetest:together:invite', token)
  const api = vi.mocked(roomAction).mockResolvedValueOnce({
    ...list,
    invitation: { kind: 'friends', name: mark.name, friend: true, temporary: true, expires: live.expires },
  }).mockResolvedValueOnce({ status: 'changedAccount' })
  show()
  expect(await screen.findByText(/откроется прежний отчёт/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Добавить и сравнить' }))
  expect(api).toHaveBeenLastCalledWith({ op: 'join', viewer: list.viewerId, friend: true, temporary: true, token })
  expect(await screen.findByText(/Аккаунт изменился/)).toBeTruthy()
  expect(sessionStorage.getItem('archetest:together:invite')).toBeNull()
  expect(screen.queryByText(/Марк/)).toBeNull()
})
