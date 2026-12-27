import { isProductionDomain } from '@letar/seo'
import { headers } from 'next/headers'

import { siteOrigin } from './_content'

export async function isStarterIndexable() {
  const host = (await headers()).get('host')
  return host?.toLowerCase() === new URL(siteOrigin).host && isProductionDomain(siteOrigin)
}
