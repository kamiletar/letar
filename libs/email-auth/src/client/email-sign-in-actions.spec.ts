/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEmailSignInActions, readEmailSignInLink } from './email-sign-in-actions'

afterEach(() => vi.unstubAllGlobals())

describe('HTTP-адаптер входа по письму', () => {
  it('отправляет код методом POST и принимает локальное продолжение', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ callbackURL: '/account' }))
    vi.stubGlobal('fetch', fetch)

    await expect(createEmailSignInActions().confirmCode('012345')).resolves.toEqual({
      ok: true,
      callbackURL: `${location.origin}/account`,
    })
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      '/api/auth/email-sign-in/complete',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ code: '012345' }),
        credentials: 'same-origin',
      }),
    )
  })

  it('отклоняет продолжение на другом origin и различает ответы ограничения частоты', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ callbackURL: '//other.example.test/account' }))
      .mockResolvedValueOnce(new Response('Too Many Requests', { status: 429 }))
    vi.stubGlobal('fetch', fetch)
    const actions = createEmailSignInActions()

    await expect(actions.confirmCode('012345')).resolves.toEqual({ ok: false })
    await expect(actions.resend()).resolves.toEqual({ ok: false, code: 'TOO_MANY_REQUESTS' })
    expect(() => createEmailSignInActions('//other.example.test/api/auth')).toThrow()
  })

  it('читает фрагмент ссылки с одним ID и одним токеном', () => {
    const challengeId = 'a'.repeat(43)
    const token = 'b'.repeat(43)
    const hash = `#challengeId=${challengeId}&token=${token}`

    expect(readEmailSignInLink(hash)).toEqual({ challengeId, token })
    expect(readEmailSignInLink(`${hash}&token=${token}`)).toBeNull()
    expect(readEmailSignInLink('#challengeId=x&token=y')).toBeNull()
  })
})
