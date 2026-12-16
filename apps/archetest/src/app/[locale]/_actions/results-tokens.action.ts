'use server'

import { getCurrentUser } from '@/lib/auth'
import { prismaAuth } from '@/lib/prisma'
import { issueResultsSecret, RESULTS_READ_SCOPE } from '@/lib/results-tokens'
import { z } from 'zod/v4'

const metadata = { id: true, name: true, expiresAt: true, createdAt: true } as const
const idSchema = z.string().min(1).max(128)
const newTokenSchema = z.object({
  name: z.string().trim().min(1).max(80),
  days: z.union([z.literal('30'), z.literal('90'), z.literal('365')]),
})

export async function listResultsTokensAction() {
  const user = await getCurrentUser()
  if (!user) {
    return { ok: false } as const
  }
  const tokens = await prismaAuth.resultsToken.findMany({
    where: { userId: user.id, revokedAt: null },
    orderBy: { createdAt: 'desc' },
    select: metadata,
  })
  return { ok: true, tokens } as const
}

export async function createResultsTokenAction(input: unknown) {
  const user = await getCurrentUser()
  const parsed = newTokenSchema.safeParse(input)
  if (!user || !parsed.success) {
    return { ok: false } as const
  }
  const { secret, secretHash } = issueResultsSecret()
  const expiresAt = new Date(Date.now() + Number(parsed.data.days) * 86_400_000)
  const token = await prismaAuth.resultsToken.create({
    data: { userId: user.id, name: parsed.data.name, expiresAt, scope: RESULTS_READ_SCOPE, secretHash },
    select: metadata,
  })
  return { ok: true, token, secret } as const
}

export async function rotateResultsTokenAction(id: unknown) {
  const user = await getCurrentUser()
  const parsed = idSchema.safeParse(id)
  if (!user || !parsed.success) {
    return { ok: false } as const
  }
  const where = { id: parsed.data, userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } }
  const token = await prismaAuth.resultsToken.findFirst({ where, select: { secretHash: true } })
  if (!token) {
    return { ok: false } as const
  }
  const { secret, secretHash } = issueResultsSecret()
  const changed = await prismaAuth.resultsToken.updateMany({
    where: { ...where, secretHash: token.secretHash },
    data: { secretHash },
  })
  return changed.count === 1 ? { ok: true, secret } as const : { ok: false } as const
}

export async function revokeResultsTokenAction(id: unknown) {
  const user = await getCurrentUser()
  const parsed = idSchema.safeParse(id)
  if (!user || !parsed.success) {
    return { ok: false } as const
  }
  const changed = await prismaAuth.resultsToken.updateMany({
    where: { id: parsed.data, userId: user.id, revokedAt: null },
    data: { revokedAt: new Date() },
  })
  return { ok: changed.count === 1 }
}
