import type { MetadataRoute } from 'next'

const PRODUCTION_URL = 'https://kamikeythe.letar.best'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/changelog/', '/privacy/'].map((path) => ({ url: PRODUCTION_URL + path }))
}
