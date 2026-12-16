import { localSessionDestination } from '@/lib/session-return'
import { expect, it } from 'vitest'
import { getQuizSignInHref, legacyEntryTarget } from './quiz-navigation'

it.each(['guidance', 'results', 'saved-result'] as const)('возвращает к экрану %s в обеих локалях', (screen) => {
  const origin = 'https://example.com'
  for (const [locale, prefix] of [['ru', ''], ['en', '/en']]) {
    const link = new URL(getQuizSignInHref(locale, screen), origin)
    const callback = link.searchParams.get('callbackURL')!
    expect(link.pathname).toBe('/sign-in')
    expect(callback).toBe(`${prefix}/test#quiz-${screen}`)
    expect(localSessionDestination(callback, origin)).toBe(callback)
  }
  expect(localSessionDestination('https://elsewhere.example/test', origin)).toBe('/')
  expect(localSessionDestination('/sign-in/complete', origin)).toBe('/')
})

it.each(['/', '/en'])('восстанавливает только известные закладки для %s', (path) => {
  const prefix = path === '/' ? '' : path
  expect(legacyEntryTarget(path, '#my-profile')).toBe(prefix + '/profile')
  for (const hash of ['#quiz-guidance', '#quiz-results', '#quiz-saved-result']) {
    expect(legacyEntryTarget(path, hash)).toBe(prefix + '/test' + hash)
  }
  for (const hash of ['', '#unknown', '#quiz-results-with-extra', '#quiz-guidance?x=1']) {
    expect(legacyEntryTarget(path, hash)).toBeNull()
  }
  expect(legacyEntryTarget(prefix + '/history', '#my-profile')).toBeNull()
  expect(legacyEntryTarget(prefix + '/test', '#quiz-guidance')).toBeNull()
})
