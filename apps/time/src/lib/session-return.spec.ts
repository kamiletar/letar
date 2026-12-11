import { describe, expect, it } from 'vitest'
import { localSessionDestination } from './session-return'

const origin = 'https://time.letar.best'

describe('Адрес возврата после входа', () => {
  it('сохраняет путь, локаль, параметры и фрагмент', () => {
    const destination = '/en/profile?view=reminders#settings'
    expect(localSessionDestination(origin + destination, origin)).toBe(destination)
  })

  it.each([
    undefined,
    ['//external.example', '/en/profile'],
    '/en/sign-in',
    '/sign-in/complete?next=%2F',
    'https://external.example',
    '//external.example',
    'https://user:password@time.letar.best/en/profile',
    'https://time.letar.best//external.example',
  ].map((value) => [value]))('возвращает на главную для %j', (value) => {
    expect(localSessionDestination(value, origin)).toBe('/')
  })
})
