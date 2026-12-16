import { act, render } from '@testing-library/react'
import { StrictMode } from 'react'
import { expect, it, vi } from 'vitest'
import { LegacyEntryRedirect } from './legacy-entry-redirect'

const router = vi.hoisted(() => ({ replace: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => router }))

it('заменяет старую закладку один раз и обрабатывает смену фрагмента до размонтирования', () => {
  const original = window.location.href
  router.replace.mockClear()
  try {
    window.history.replaceState(null, '', '/en?source=legacy#quiz-guidance')
    const view = render(
      <StrictMode>
        <LegacyEntryRedirect />
      </StrictMode>,
    )
    expect(router.replace.mock.calls).toEqual([['/en/test#quiz-guidance']])
    act(() => {
      window.history.replaceState(null, '', '/en#my-profile')
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(router.replace.mock.calls).toEqual([['/en/test#quiz-guidance'], ['/en/profile']])
    view.unmount()
    window.history.replaceState(null, '', '/en#quiz-results')
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(router.replace).toHaveBeenCalledTimes(2)
  } finally {
    window.history.replaceState(null, '', original)
  }
})
