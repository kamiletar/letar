/** @vitest-environment jsdom */
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthSessionChangeSignal, AuthSessionSync, type AuthSessionSyncProps } from './auth-session-sync'
import { listenForAuthSessionChanges, notifyAuthSessionChanged } from './session-change-channel'

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }))
const router = { refresh }

vi.mock('next/navigation', () => ({
  useRouter: () => router,
}))

type SessionState = ReturnType<AuthSessionSyncProps['authClient']['useSession']>

function setup() {
  const refetch = vi.fn<SessionState['refetch']>().mockResolvedValue(undefined)
  const onSessionChange = vi.fn()
  let session: SessionState = { data: null, isPending: false, isRefetching: false, error: null, refetch }
  const authClient = { useSession: () => session }
  const element = <AuthSessionSync authClient={authClient} scope="exdn" onSessionChange={onSessionChange} />
  const { rerender } = render(element)
  return {
    refetch,
    onSessionChange,
    update(next: Partial<SessionState>) {
      session = { ...session, ...next }
      rerender(<AuthSessionSync authClient={authClient} scope="exdn" onSessionChange={onSessionChange} />)
    },
  }
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  vi.useRealTimers()
})

describe('синхронизация сессии вкладок', () => {
  it('проверяет только нужную область и обновляет маршрут при смене сессии', async () => {
    const { refetch, update, onSessionChange } = setup()

    notifyAuthSessionChanged('hub')
    window.dispatchEvent(new StorageEvent('storage', { key: 'letar:auth-session-changed:hub', newValue: 'hub-1' }))
    expect(refetch).not.toHaveBeenCalled()
    notifyAuthSessionChanged('exdn')
    await waitFor(() => expect(refetch).toHaveBeenCalledExactlyOnceWith({ query: { disableCookieCache: true } }))
    expect(refresh).not.toHaveBeenCalled()

    update({ data: { session: { id: 'session-1' }, user: { id: 'user-1' } } })
    update({ data: { session: { id: 'session-1' }, user: { id: 'user-1' } } })
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(onSessionChange).toHaveBeenCalledTimes(1)

    update({ data: null })
    expect(refresh).toHaveBeenCalledTimes(2)
    expect(onSessionChange).toHaveBeenCalledTimes(2)
  })

  it('объединяет соседние уведомления и сразу запрашивает более свежую сессию', async () => {
    const { refetch } = setup()
    let finish!: () => void
    refetch.mockImplementationOnce(() =>
      new Promise<void>((resolve) => {
        finish = resolve
      })
    )

    const name = 'letar:auth-session-changed:exdn'
    for (const signal of ['first', 'first', 'second']) {
      window.dispatchEvent(new StorageEvent('storage', { key: name, newValue: signal }))
    }
    await waitFor(() => expect(refetch).toHaveBeenCalledTimes(1))
    window.dispatchEvent(new StorageEvent('storage', { key: name, newValue: 'third' }))
    window.dispatchEvent(new StorageEvent('storage', { key: name, newValue: 'fourth' }))
    await waitFor(() => expect(refetch).toHaveBeenCalledTimes(2))
    finish()
  })

  it('перечитывает сессию после восстановления страницы и временного сетевого сбоя', async () => {
    vi.useFakeTimers()
    const { refetch, update } = setup()
    update({ data: { session: { id: 'session-1' }, user: { id: 'user-1' } } })
    refresh.mockClear()
    update({ error: { status: 503 } })
    expect(refresh).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_001)
    })
    expect(refetch).toHaveBeenCalledTimes(1)

    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(refetch).toHaveBeenCalledTimes(2)
    update({ error: { status: 401 }, data: null })
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('публикует сигнал по возвращении из серверного callback', () => {
    const signal = vi.fn()
    const unlisten = listenForAuthSessionChanges('callback', signal)
    try {
      render(<AuthSessionChangeSignal scope="callback" />)
      expect(signal).toHaveBeenCalledTimes(1)
      expect(window.localStorage.getItem('letar:auth-session-changed:callback')).toMatch(/^.{1,128}$/)
    } finally {
      unlisten()
    }
  })
})
