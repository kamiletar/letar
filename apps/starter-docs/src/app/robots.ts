import type { MetadataRoute } from 'next'

import { siteOrigin } from './_content'
import { isStarterIndexable } from './_indexing'

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (!(await isStarterIndexable())) { return { rules: { userAgent: '*', disallow: '/' } } }

  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: new URL('/sitemap.xml', siteOrigin).href,
  }
}
