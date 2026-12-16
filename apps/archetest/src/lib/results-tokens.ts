import 'server-only'

import { createHash, randomBytes } from 'node:crypto'
import { prismaAuth } from './prisma'

export const RESULTS_READ_SCOPE = 'results:read'
const limit = 60
const windowMs = 60_000
const tokenPattern = /^Bearer (at_result_[A-Za-z0-9_-]{43})$/i

function hash(secret: string) {
  return createHash('sha256').update(secret).digest('hex')
}

export function issueResultsSecret() {
  const secret = `at_result_${randomBytes(32).toString('base64url')}`
  return { secret, secretHash: hash(secret) }
}

/** Погашение лимита, проверка срока и отзыва происходят под одной блокировкой строки. */
export async function authorizeResultsRead(authorization: string | null, now = new Date()) {
  const secret = authorization?.match(tokenPattern)?.[1]
  if (!secret) {
    return { status: 401 } as const
  }
  const secretHash = hash(secret)
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs)
  const [admitted] = await prismaAuth.$queryRaw<{ userId: string }[]>`
    UPDATE "ResultsToken"
       SET "rateCount" = CASE WHEN "rateWindow" = ${windowStart} THEN "rateCount" + 1 ELSE 1 END,
           "rateWindow" = ${windowStart}
     WHERE "secretHash" = ${secretHash} AND "scope" = ${RESULTS_READ_SCOPE}
       AND "revokedAt" IS NULL AND "expiresAt" > ${now}
       AND ("rateWindow" IS NULL OR "rateWindow" < ${windowStart}
         OR ("rateWindow" = ${windowStart} AND "rateCount" < ${limit}))
     RETURNING "userId"
  `
  if (admitted) {
    return { status: 200, userId: admitted.userId } as const
  }
  const token = await prismaAuth.resultsToken.findUnique({
    where: { secretHash },
    select: { expiresAt: true, revokedAt: true, scope: true },
  })
  if (!token || token.revokedAt || token.expiresAt <= now) {
    return { status: 401 } as const
  }
  if (token.scope !== RESULTS_READ_SCOPE) {
    return { status: 403 } as const
  }
  return { status: 429, retryAfter: Math.ceil((windowStart.getTime() + windowMs - now.getTime()) / 1000) } as const
}
