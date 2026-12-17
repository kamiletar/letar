'use server'

import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma, prisma } from '@/lib/db'
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { z } from 'zod/v4'
import { VIEW_CODES } from '../_lib/perspectives'
import { getLeadingCharacterTraits } from '../_lib/profile-sections'
import { readCumulativeProfile } from '../_lib/server-scoring'
import { change, command, createState, kind, type Pair, project, type Trait } from './model'

const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const roomId = z.string().min(1).max(100)
const request = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('list'), token: z.string().regex(/^[\w-]{43}$/).optional() }),
  z.strictObject({ op: z.literal('create'), kind }),
  z.strictObject({ op: z.literal('join'), token: z.string().regex(/^[\w-]{43}$/) }),
  z.strictObject({ op: z.literal('open'), id: roomId }),
  z.strictObject({ op: z.literal('close'), id: roomId }),
  z.strictObject({ op: z.literal('replace'), id: roomId }),
  z.strictObject({
    op: z.literal('write'),
    id: roomId,
    revision: z.number().int().nonnegative(),
    host: z.boolean(),
    action: command,
  }),
])
export type Request = z.infer<typeof request>
type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>

async function available(session: Session) {
  const db = getEnhancedPrisma(await getDbUser(session))
  const { scores } = await readCumulativeProfile(db, session.user.id)
  if (!scores) { return [] }
  const { leaders } = getLeadingCharacterTraits(scores.normalized, scores.relevantCounts, scores.confidence)
  return leaders.map((item) => item.code).filter((code): code is Trait => VIEW_CODES.some((c) => c === code))
}

export async function roomAction(input: Request) {
  const session = await getSession()
  if (!session?.user.id) { return { status: 'login' } as const }
  const parsed = request.safeParse(input)
  const failed = { status: 'unavailable' } as const
  if (!parsed.success) { return failed }
  const req = parsed.data
  const userId = session.user.id
  const rooms = prisma.togetherRoom
  const member = { OR: [{ hostId: userId }, { guestId: userId }], expiresAt: { gt: new Date() } }
  if (req.op === 'list') {
    await rooms.deleteMany({ where: { expiresAt: { lte: new Date() } } })
    const invitation = req.token
      ? await rooms.findFirst({
        where: { inviteHash: digest(req.token), guestId: null, hostId: { not: userId }, expiresAt: { gt: new Date() } },
        select: { state: true, expiresAt: true },
      })
      : null
    const rows = await rooms.findMany({
      where: member,
      orderBy: { expiresAt: 'desc' },
      select: { id: true, expiresAt: true, guestId: true, state: true },
    })
    return {
      status: 'list',
      viewerId: userId,
      invitation: invitation
        ? { kind: (JSON.parse(invitation.state) as Pair).kind, expires: invitation.expiresAt.getTime() }
        : null,
      traits: await available(session),
      rooms: rows.map(({ id, expiresAt, guestId, state }) => ({
        id,
        kind: (JSON.parse(state) as Pair).kind,
        code: (JSON.parse(state) as Pair).code,
        expires: expiresAt.getTime(),
        paired: !!guestId,
      })),
    } as const
  }
  if (req.op === 'create') {
    if (await rooms.count({ where: member }) >= 10) { return { status: 'limit' } as const }
    const token = randomBytes(32).toString('base64url')
    const state = createState(req.kind, randomInt(100000, 1000000).toString())
    const { id } = await rooms.create({
      data: {
        hostId: userId,
        state: JSON.stringify(state),
        inviteHash: digest(token),
        expiresAt: new Date(Date.now() + 30 * 86400000),
      },
    })
    return { status: 'created', id, token } as const
  }
  if (req.op === 'join') {
    const inviteHash = digest(req.token)
    const row = await rooms.findUnique({ where: { inviteHash }, select: { id: true } })
    if (!row) { return failed }
    const { count } = await rooms.updateMany({
      where: { id: row.id, inviteHash, guestId: null, hostId: { not: userId }, expiresAt: { gt: new Date() } },
      data: { guestId: userId, inviteHash: null, revision: { increment: 1 } },
    })
    return count ? { status: 'joined' as const, id: row.id } : failed
  }
  const where = { ...member, id: req.id }
  if (req.op === 'close') {
    await rooms.deleteMany({ where })
    return { status: 'closed' } as const
  }
  if (req.op === 'replace') {
    const token = randomBytes(32).toString('base64url')
    const { count } = await rooms.updateMany({
      where: { ...where, hostId: userId, guestId: null },
      data: { inviteHash: digest(token), revision: { increment: 1 } },
    })
    return count ? { status: 'created' as const, id: req.id, token } : failed
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    const row = await rooms.findFirst({ where })
    if (!row) { return failed }
    const pair: Pair = JSON.parse(row.state)
    const host = row.hostId === userId
    const side = host ? 'a' : 'b'
    if (req.op === 'open') {
      return {
        status: 'room',
        viewerId: userId,
        id: row.id,
        revision: row.revision,
        expires: row.expiresAt.getTime(),
        paired: !!row.guestId,
        host,
        canStart: row.expiresAt.getTime() > Date.now() + 7 * 86400000,
        canReview: !!pair.plan?.until && pair.plan.until <= Date.now(),
        report: project(pair, side),
      } as const
    }
    // Пара независимых ответов может прийти с одной версией до следующего обновления вкладки.
    const parallel = row.revision === req.revision + 1 && pair.last?.action === req.action.type
      && pair.last.side !== side && ['share', 'accept', 'review'].includes(req.action.type)
    if (!row.guestId || host !== req.host || (row.revision !== req.revision && !parallel)) {
      return { status: 'changed' } as const
    }
    if (req.action.type === 'share' && req.action.sheet.traits.length) {
      const allowed = await available(session)
      if (req.action.sheet.traits.some((code) => !allowed.includes(code))) { return { status: 'refresh' } as const }
    }
    const next = change(pair, side, req.action, Date.now())
    if (!next || (req.action.type === 'accept' && row.expiresAt.getTime() <= Date.now() + 7 * 86400000)) {
      return failed
    }
    // Не дать старой вкладке восстановить отозванное согласие или принять другой текст.
    const { count } = await rooms.updateMany({
      where: { ...where, revision: row.revision, expiresAt: { gt: new Date() } },
      data: { state: JSON.stringify(next), revision: { increment: 1 } },
    })
    if (count) {
      return { status: 'saved' } as const
    }
  }
  return { status: 'changed' } as const
}
export type Response = Awaited<ReturnType<typeof roomAction>>
export type Room = Extract<Response, { status: 'room' }>
