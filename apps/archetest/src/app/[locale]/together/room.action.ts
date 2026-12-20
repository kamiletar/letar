'use server'

import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma, prisma } from '@/lib/db'
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { z } from 'zod/v4'
import { readCumulativeProfile } from '../_lib/server-scoring'
import { change, command, createState, kind, type Move, type Pair, project } from './model'
import { snapshot } from './snapshot'

// Для действующей дружбы срок ограничен удалением связи или аккаунта.
const persistent = new Date('9999-12-31T00:00:00Z')
const names = { select: { name: true } } as const
function display(name?: string | null) {
  return name && !name.includes('@') ? name.trim().slice(0, 60) : ''
}
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
// Ссылка одноразовая. После принятия её уникальное место занимает ключ пары,
// чтобы два встречных приглашения не создали две независимые связи.
const friendshipKey = (a: string, b: string) => 'pair:' + digest(JSON.stringify([a, b].sort()))
async function connect(key: string, save: () => Promise<{ count: number }>) {
  const existing = () => prisma.togetherRoom.findUnique({ where: { inviteHash: key }, select: { id: true } })
  if (await existing()) { return null }
  try {
    return await save()
  } catch (error) {
    if (await existing()) { return null }
    throw error
  }
}
const roomId = z.string().min(1).max(100)
const request = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('list'), token: z.string().regex(/^[\w-]{43}$/).optional() }),
  z.strictObject({ op: z.literal('notices') }),
  z.strictObject({
    op: z.literal('create'),
    kind,
    friend: z.literal(true).optional(),
    workProfiles: z.literal(true).optional(),
  }),
  z.strictObject({
    op: z.literal('join'),
    friend: z.literal(true).optional(),
    workProfiles: z.literal(true).optional(),
    token: z.string().regex(/^[\w-]{43}$/),
  }),
  z.strictObject({
    op: z.literal('open'),
    id: roomId,
    knownRevision: z.number().int().nonnegative().optional(),
    viewer: z.string().optional(),
  }),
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
  return snapshot(scores).traits
}

async function current(userId: string) {
  // Идентификаторы берём только из проверенной связи, ответы теста остаются на сервере.
  const { scores } = await readCumulativeProfile(prisma, userId)
  return snapshot(scores)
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
  if (req.op === 'notices') {
    const rows = await rooms.findMany({ where: member, select: { hostId: true, guestId: true, state: true } })
    let count = 0
    for (const row of rows) {
      const pair: Pair = JSON.parse(row.state)
      if (row.guestId && pair.workProfiles === (row.hostId === userId ? 'b' : 'a')) { count++ }
    }
    return { status: 'notices', count } as const
  }
  if (req.op === 'list') {
    await rooms.deleteMany({ where: { expiresAt: { lte: new Date() } } })
    const invitation = req.token
      ? await rooms.findFirst({
        where: { inviteHash: digest(req.token), guestId: null, hostId: { not: userId }, expiresAt: { gt: new Date() } },
        select: { state: true, expiresAt: true, host: names },
      })
      : null
    const rows = await rooms.findMany({
      where: member,
      orderBy: { expiresAt: 'desc' },
      select: { id: true, expiresAt: true, hostId: true, guestId: true, state: true, host: names, guest: names },
    })
    const invite = invitation ? JSON.parse(invitation.state) as Pair : null
    const entries = rows.map((row) => ({ ...row, pair: JSON.parse(row.state) as Pair }))
    const summaries = entries.map(({ id, expiresAt, guestId, pair }) => ({
      id,
      kind: pair.kind,
      code: pair.code,
      expires: expiresAt.getTime(),
      paired: !!guestId,
      friend: pair.friend === 'live',
    }))
    const contacts = new Map<string, { name: string; roles: typeof summaries }>()
    for (const [i, { hostId, guestId, pair, host, guest }] of entries.entries()) {
      if (!guestId) { continue }
      const otherId = hostId === userId ? guestId : hostId
      const entry = contacts.get(otherId) ?? { name: '', roles: [] }
      // Имя доступно при обмене профилями. В старом рабочем отчёте остаётся знакомый код.
      if (!entry.name && (pair.friend === 'live' || pair.workProfiles === 'live')) {
        entry.name = display(guestId === userId ? host.name : guest?.name)
      }
      entry.roles.push(summaries[i])
      contacts.set(otherId, entry)
    }
    return {
      status: 'list',
      viewerId: userId,
      invitation: invitation && invite
        ? {
          ...(invite.friend && { friend: true as const, name: display(invitation.host.name) }),
          ...(invite.kind === 'work' && invite.workProfiles === 'a'
            && { workProfiles: true as const, name: display(invitation.host.name) }),
          kind: invite.kind,
          expires: invitation.expiresAt.getTime(),
        }
        : null,
      rooms: summaries,
      contacts: [...contacts.values()],
      requests: entries.flatMap(({ hostId, guestId, pair, id }) =>
        guestId && pair.workProfiles === (hostId === userId ? 'b' : 'a') ? [{ id, code: pair.code }] : []
      ),
    } as const
  }
  if (req.op === 'create') {
    if ((req.friend && req.kind === 'work') || (req.workProfiles && req.kind !== 'work')) { return failed }
    if (await rooms.count({ where: member }) >= 10) { return { status: 'limit' } as const }
    const token = randomBytes(32).toString('base64url')
    const state = createState(req.kind, randomInt(100000, 1000000).toString())
    if (req.friend) { state.friend = 'a' }
    if (req.workProfiles) { state.workProfiles = 'a' }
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
    const row = await rooms.findUnique({ where: { inviteHash }, select: { id: true, state: true, hostId: true } })
    if (!row || row.hostId === userId) { return failed }
    const pair = JSON.parse(row.state) as Pair
    if (Boolean(pair.friend) !== Boolean(req.friend)) { return failed }
    // Старое приглашение в рабочую комнату не даёт согласия на показ профилей.
    if ((pair.kind === 'work' && pair.workProfiles === 'a') !== Boolean(req.workProfiles)) { return failed }
    const next = req.friend
      ? change(pair, 'b', { type: 'friend' }, Date.now())
      : req.workProfiles
      ? change(pair, 'b', { type: 'workProfiles', enabled: true }, Date.now())
      : pair
    if (!next) { return failed }
    const key = req.friend ? friendshipKey(row.hostId, userId) : null
    const join = () =>
      rooms.updateMany({
        where: { id: row.id, inviteHash, guestId: null, hostId: { not: userId }, expiresAt: { gt: new Date() } },
        data: {
          guestId: userId,
          inviteHash: key,
          ...((req.friend || req.workProfiles) && { state: JSON.stringify(next) }),
          ...(req.friend && { expiresAt: persistent }),
          revision: { increment: 1 },
        },
      })
    const result = key ? await connect(key, join) : await join()
    if (!result) { return { status: 'duplicate' } as const }
    return result.count ? { status: 'joined' as const, id: row.id } : failed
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
      if (pair.friend === 'live' && req.viewer === userId && req.knownRevision === row.revision) {
        return { status: 'unchanged' } as const
      }
      let name = ''
      let workScores:
        | { mine: Awaited<ReturnType<typeof current>>; other: Awaited<ReturnType<typeof current>> }
        | undefined
      const work = pair.kind === 'work' && row.guestId
      const friendship = work && row.guestId
        ? await rooms.findFirst({
          where: { ...member, inviteHash: friendshipKey(row.hostId, row.guestId) },
          select: { id: true },
        })
        : null
      const workProfiles = work && (pair.workProfiles === 'live' || friendship)
      const friendProfiles = pair.kind !== 'work' && pair.friend === 'live' && pair.a.sheet && pair.b.sheet
      if (row.guestId && (workProfiles || friendProfiles)) {
        const [a, b, person] = await Promise.all([
          current(row.hostId),
          current(row.guestId),
          prisma.user.findUnique({ where: { id: host ? row.guestId : row.hostId }, select: { name: true } }),
        ])
        if (!await rooms.findFirst({ where: { ...where, revision: row.revision }, select: { id: true } })) { continue }
        if (
          workProfiles && friendship && pair.workProfiles !== 'live'
          && !await rooms.findFirst({ where: { ...member, id: friendship.id }, select: { id: true } })
        ) { continue }
        name = display(person?.name)
        if (workProfiles) { workScores = host ? { mine: a, other: b } : { mine: b, other: a } }
        if (pair.a.sheet && pair.b.sheet && friendProfiles) {
          pair.a.sheet = { ...pair.a.sheet, ...a }
          pair.b.sheet = { ...pair.b.sheet, ...b }
        }
      }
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
        ...(name && { name }),
        ...(workScores && { workScores }),
        ...(friendship && { friendshipId: friendship.id }),
        report: project(pair, side),
      } as const
    }
    // Пара независимых ответов может прийти с одной версией до следующего обновления вкладки.
    const parallel = row.revision === req.revision + 1 && pair.last?.action === req.action.type
      && pair.last.side !== side
      && (['share', 'accept', 'review', 'friend', 'answer', 'contact'].includes(req.action.type)
        || req.action.type === 'workProfiles' && req.action.enabled && pair.workProfiles === pair.last.side)
    if (!row.guestId || host !== req.host || (row.revision !== req.revision && !parallel)) {
      return { status: 'changed' } as const
    }
    if (req.action.type === 'share' && req.action.sheet.traits.length) {
      const allowed = await available(session)
      if (req.action.sheet.traits.some((code) => !allowed.includes(code))) { return { status: 'refresh' } as const }
    }
    const next = change(pair, side, req.action, Date.now())
    if (
      !next || (['accept', 'propose'].includes(req.action.type) && row.expiresAt.getTime() <= Date.now() + 7 * 86400000)
    ) {
      return failed
    }
    // Не дать старой вкладке восстановить отозванное согласие или принять другой текст.
    const key = pair.friend !== 'live' && next.friend === 'live' ? friendshipKey(row.hostId, row.guestId) : null
    const write = () =>
      rooms.updateMany({
        where: { ...where, revision: row.revision, expiresAt: { gt: new Date() } },
        data: {
          ...(key && { expiresAt: persistent, inviteHash: key }),
          state: JSON.stringify(next),
          revision: { increment: 1 },
        },
      })
    const result = key ? await connect(key, write) : await write()
    if (!result) { return { status: 'duplicate' } as const }
    if (result.count) {
      return { status: 'saved' } as const
    }
  }
  return { status: 'changed' } as const
}
export type Response = Awaited<ReturnType<typeof roomAction>>
export type Room = Extract<Response, { status: 'room' }>
export type Interaction = { room: Room; busy: boolean; move: (action: Move) => Promise<boolean> }
