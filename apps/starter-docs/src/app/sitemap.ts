import type { MetadataRoute } from 'next'

import { docs, siteOrigin } from './_content'
import { isStarterIndexable } from './_indexing'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!(await isStarterIndexable())) { return [] }

  const paths = ['/', '/docs', ...docs.map(({ slug }) => '/docs/' + slug)]
  return paths.map((path) => ({ url: new URL(path, siteOrigin).href }))
}
