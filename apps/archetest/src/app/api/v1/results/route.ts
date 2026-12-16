import { createResultsResponse } from '@/app/[locale]/_lib/results-api-contract'
import { readCumulativeProfile } from '@/app/[locale]/_lib/server-scoring'
import { getEnhancedPrisma } from '@/lib/db'
import { authorizeResultsRead } from '@/lib/results-tokens'

export const dynamic = 'force-dynamic'

const noStore = { 'Cache-Control': 'private, no-store' }

export async function GET(request: Request) {
  try {
    const access = await authorizeResultsRead(request.headers.get('Authorization'))
    switch (access.status) {
      case 401:
        return Response.json({ error: 'unauthorized' }, {
          status: 401,
          headers: { ...noStore, 'WWW-Authenticate': 'Bearer' },
        })
      case 403:
        return Response.json({ error: 'insufficient_scope' }, { status: 403, headers: noStore })
      case 429:
        return Response.json({ error: 'rate_limit' }, {
          status: 429,
          headers: { ...noStore, 'Retry-After': String(access.retryAfter) },
        })
      case 200: {
        const db = getEnhancedPrisma({ id: access.userId, roles: [] })
        const { scores } = await readCumulativeProfile(db, access.userId)
        return Response.json(createResultsResponse(scores, new Date()), { headers: noStore })
      }
    }
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 503, headers: noStore })
  }
}
