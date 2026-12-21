import { afterEach, expect, it, vi } from 'vitest'
import { metadata as signIn } from './(auth)/layout'
import { metadata as cabinet } from './[locale]/cabinet/layout'
import { metadata as settings } from './[locale]/settings/layout'
import robots from './robots'

vi.mock('@/app/_components/providers', () => ({ Providers: vi.fn() }))

afterEach(() => {
  vi.unstubAllEnvs()
})

it('вход, кабинет и настройки разрешают роботу прочитать noindex на основном домене', () => {
  vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://archetest.letar.best')
  expect(robots().rules).toEqual({ userAgent: '*', allow: '/', disallow: ['/api/', '/dev/', '/en/dev/'] })
  for (const metadata of [signIn, cabinet, settings]) {
    expect(metadata.robots).toEqual({ index: false, follow: false })
  }
})

it('на тестовом домене обход закрыт целиком', () => {
  vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://example.com')
  expect(robots().rules).toEqual({ userAgent: '*', disallow: '/' })
})
