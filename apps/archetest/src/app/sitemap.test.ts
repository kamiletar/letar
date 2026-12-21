import { afterEach, expect, it, vi } from 'vitest'
import { ALL_SCALE_CODES } from './[locale]/_data/personality-types'
import sitemap from './sitemap'

afterEach(() => vi.unstubAllEnvs())

it('возвращает пустую карту без базового адреса', () => {
  vi.stubEnv('NEXT_PUBLIC_APP_URL', undefined)
  expect(sitemap()).toEqual([])
})

it('содержит только публичные адреса, без дублей и с парой языков', () => {
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com/')
  const map = sitemap()
  const codes = ALL_SCALE_CODES.map((code) => `/archetypes/${code.toLowerCase()}`)
  const paths = ['/', '/for-professionals', '/privacy', '/example', '/methodology', '/archetypes', ...codes]
  expect(map.map(({ url }) => new URL(url).pathname).sort())
    .toEqual(paths.flatMap((path) => [path, path === '/' ? '/en' : `/en${path}`]).sort())
  for (const entry of map) {
    expect(entry).not.toHaveProperty('lastModified')
    const languages = entry.alternates?.languages
    expect(Object.values(languages ?? {})).toContain(entry.url)
    expect(languages?.ru).toMatch(/^https:\/\/example\.com(?:$|\/(?!en(?:\/|$)))/)
    expect(languages?.en).toMatch(/^https:\/\/example\.com\/en(?:\/|$)/)
    expect(entry.url).not.toMatch(/\?|#|\/(profile|history|test|dev)(\/|$)/)
  }
})
