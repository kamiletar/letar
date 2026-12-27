import { afterEach, describe, expect, it, vi } from 'vitest'

import { siteOrigin } from './_content'
import robots from './robots'
import sitemap from './sitemap'

const request = vi.hoisted(() => ({ host: '' }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ host: request.host }),
}))

describe('индексация Starter Docs', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('открывает канонический сайт и строит карту его страниц', async () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', siteOrigin)
    request.host = new URL(siteOrigin).host

    expect(await robots()).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: siteOrigin + '/sitemap.xml',
    })
    const urls = (await sitemap()).map(({ url }) => url)
    expect(urls).toContain(siteOrigin + '/docs/quickstart')
    expect(urls.every((url) => new URL(url).origin === siteOrigin)).toBe(true)
    expect(urls.length).toBe(new Set(urls).size)
  })

  it('закрывает другие хосты и staging даже при каноническом Host', async () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', siteOrigin)
    request.host = 'staging.example.invalid'
    expect(await robots()).toEqual({ rules: { userAgent: '*', disallow: '/' } })
    expect(await sitemap()).toEqual([])

    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://staging.example.invalid')
    request.host = new URL(siteOrigin).host
    expect(await sitemap()).toEqual([])
  })
})
