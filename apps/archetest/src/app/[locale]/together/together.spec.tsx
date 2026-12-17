import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
})

it('показывает тему до согласия и повторно обрабатывает приглашение в той же вкладке', async () => {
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
    traits: [],
    invitation: { kind: 'work', expires: Date.now() + 100000 },
  })
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={{}}>
        <Together />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  expect(await screen.findByText('Вас пригласили · Коллеги')).toBeTruthy()
  expect(screen.getByText(/Радары и триады доступны при взаимном обмене профилями/)).toBeTruthy()
  expect(location.hash).toBe('')
  fireEvent.click(screen.getByRole('button', { name: 'Отказаться' }))
  expect(sessionStorage.getItem('archetest:together:invite')).toBeNull()
  expect(screen.getByRole('button', { name: 'Друзья' })).toBeTruthy()
  history.replaceState({ __NA: true }, '', href)
  fireEvent(window, new PopStateEvent('popstate'))
  expect(location.hash).toBe('')
  expect(history.state).toBeNull()
  fireEvent(window, new Event('hashchange'))
  expect(await screen.findByText('Вас пригласили · Коллеги')).toBeTruthy()
  expect(vi.mocked(roomAction).mock.calls).toEqual([[{ op: 'list', token }], [{ op: 'list', token }]])
})
