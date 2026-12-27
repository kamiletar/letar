import { describe, expect, it, vi } from 'vitest'

import sitemap from './sitemap'

const site = 'https://mandala.letar.best'

vi.mock('@/app/_components/json-ld', () => ({ SITE_URL: 'https://mandala.letar.best' }))
vi.mock('@/lib/db', () => ({
  getEnhancedPrisma: () => ({
    mandala: { findMany: async () => [{ slug: 'anahata', updatedAt: new Date('2026-12-22') }] },
    product: { findMany: async () => [] },
    contentPage: { findMany: async () => [] },
  }),
}))

describe('карта локалей Mandala', () => {
  it.each([
    ['/', '/en'],
    ['/shop', '/en/shop'],
    ['/mandalas/anahata', '/en/mandalas/anahata'],
  ])('публикует итоговые URL и hreflang для %s и %s', async (ru, en) => {
    const urls = await sitemap()
    const languages = { ru: site + ru, en: site + en, 'x-default': site + ru }

    for (const path of [ru, en]) {
      expect(urls.find(({ url }) => url === site + path)?.alternates?.languages).toEqual(languages)
    }

    expect(urls.some(({ url }) => url === site + '/en/')).toBe(false)
  })
})
