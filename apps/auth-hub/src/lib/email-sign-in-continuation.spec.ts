import { describe, expect, it } from 'vitest'
import {
  bindEmailSignInContinuation,
  continueEmailSignInOidc,
  readBoundEmailSignInContinuation,
} from './email-sign-in-continuation'
import { EMAIL_SIGN_IN_OIDC_PATH } from './email-sign-in-paths'

describe('Продолжение подписанного OIDC-входа', () => {
  it('связывает параметры с выданной сессией и отклоняет их после смены аккаунта', () => {
    const target = new URL(`https://auth.example.test${EMAIL_SIGN_IN_OIDC_PATH}?scope=openid%20profile&state=one`)
    const ticket = bindEmailSignInContinuation(target, 'new-session', 'fixture-secret')
    expect(readBoundEmailSignInContinuation(ticket, 'new-session', 'fixture-secret')?.searchParams.get('state')).toBe(
      'one',
    )
    expect(readBoundEmailSignInContinuation(ticket, 'different-session', 'fixture-secret')).toBeNull()
    ticket.searchParams.set('state', 'another-request')
    expect(readBoundEmailSignInContinuation(ticket, 'new-session', 'fixture-secret')).toBeNull()
  })

  it('снимает ограничения повторного входа только после выдачи новой сессии', () => {
    const issuedAt = 1_800_000_000_123
    const searchParams = new URLSearchParams({
      client_id: 'oidc-fixture',
      prompt: 'login consent',
      state: 'opaque-client-state',
      code_challenge: 'pkce-value',
      code_challenge_method: 'S256',
      max_age: '0',
    })
    expect(continueEmailSignInOidc({ searchParams, issuedAt }, new Date(issuedAt - 1))).toBeNull()
    const continued = continueEmailSignInOidc({ searchParams, issuedAt }, new Date(issuedAt))
    const params = new URL(continued ?? '/', 'https://auth.example.test').searchParams
    expect(Object.fromEntries(params)).toEqual({
      client_id: 'oidc-fixture',
      prompt: 'consent',
      state: 'opaque-client-state',
      code_challenge: 'pkce-value',
      code_challenge_method: 'S256',
    })
  })
})
