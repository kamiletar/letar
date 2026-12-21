'use server'

import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma, prisma } from '@/lib/db'
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { z } from 'zod/v4'
import { readCumulativeProfile } from '../_lib/server-scoring'
import { type ContactLabel, contactLabels } from './labels'
import { change, command, createState, kind, type Move, type Pair, project } from './model'
import { snapshot } from './snapshot'
import { maxContacts, minContacts, validTeam } from './team-size'

// Постоянный обмен действует до удаления связи или аккаунта.
const persistent = new Date('9999-12-31T00:00:00Z')
const names = { select: { name: true } } as const
function display(name?: string | null) {
  return name && !name.includes('@') ? name.trim().slice(0, 60) : ''
}
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
// Ссылка одноразовая. После принятия её уникальное место занимает ключ пары,
// чтобы два встречных приглашения не создали две независимые связи.
const friendshipKey = (a: string, b: string) => 'pair:' + digest(JSON.stringify([a, b].sort()))
const contactKey = (viewer: string, other: string) => digest(JSON.stringify(['contact', viewer, other]))
const between = (a: string, b: string) => ({ OR: [{ hostId: a, guestId: b }, { hostId: b, guestId: a }] })
function grantsProfiles(pair: Pair) {
  return pair.friend === 'live' || pair.workProfiles === 'live'
}

// Две встречные ссылки должны дать одну связь. Удаление берёт ту же блокировку
// перед проверкой исходной записи и закрытием всех обменов с этим человеком.
async function withParticipants<T>(
  a: string,
  b: string,
  run: (rooms: typeof prisma.togetherRoom) => Promise<T>,
) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id IN (${a}, ${b}) ORDER BY id FOR UPDATE`
    return run(tx.togetherRoom)
  })
}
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
const viewer = z.string().optional()
const request = z.discriminatedUnion('op', [
  z.strictObject({
    op: z.literal('list'),
    viewer,
    token: z.string().regex(/^[\w-]{43}$/).optional(),
    poll: z.literal(true).optional(),
  }),
  z.strictObject({ op: z.literal('notices'), viewer }),
  z.strictObject({ op: z.literal('invite'), viewer, access: z.enum(['ongoing', 'temporary']) }),
  z.strictObject({
    op: z.literal('create'),
    viewer,
    kind,
    friend: z.literal(true).optional(),
    workProfiles: z.literal(true).optional(),
  }),
  z.strictObject({
    op: z.literal('join'),
    viewer,
    temporary: z.literal(true).optional(),
    friend: z.literal(true).optional(),
    workProfiles: z.literal(true).optional(),
    token: z.string().regex(/^[\w-]{43}$/),
  }),
  z.strictObject({
    op: z.literal('open'),
    id: roomId,
    knownRevision: z.number().int().nonnegative().optional(),
    viewer,
  }),
  z.strictObject({ op: z.literal('close'), id: roomId, viewer, pending: z.literal(true).optional() }),
  z.strictObject({ op: z.literal('removeContact'), id: roomId, viewer }),
  z.strictObject({
    op: z.literal('labels'),
    id: roomId,
    viewer: z.string().min(1),
    labels: z.array(z.enum(contactLabels)).max(contactLabels.length).refine((items) =>
      new Set(items).size === items.length
    ),
  }),
  z.strictObject({ op: z.literal('replace'), id: roomId, viewer }),
  z.strictObject({
    op: z.literal('write'),
    viewer,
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

const teamIds = z.array(roomId).min(minContacts).max(maxContacts).refine(validTeam)
const teamRequest = z.strictObject({
  viewer: z.string().min(1),
  ids: teamIds,
  alternative: teamIds.optional(),
})

// Только личное представление. Ни новой связи между контактами, ни общего получателя нет.
export async function readTeam(input: z.infer<typeof teamRequest>) {
  const userId = (await getSession())?.user.id
  if (!userId) { return { status: 'login' } as const }
  const unavailable = { status: 'unavailable' } as const
  const parsed = teamRequest.safeParse(input)
  if (!parsed.success) { return unavailable }
  if (userId !== parsed.data.viewer) { return { status: 'changedAccount' } as const }
  const { ids, alternative = [] } = parsed.data
  const linkIds = [...new Set([...ids, ...alternative])]
  const links = async () => {
    const rows = await prisma.togetherRoom.findMany({
      where: {
        id: { in: linkIds },
        OR: [{ hostId: userId }, { guestId: userId }],
        expiresAt: { gt: new Date() },
      },
      select: { id: true, hostId: true, guestId: true, state: true, revision: true, expiresAt: true },
    })
    return linkIds.flatMap((id) => {
      const row = rows.find((item) => item.id === id)
      if (!row?.guestId) { return [] }
      const pair: Pair = JSON.parse(row.state)
      const shared = pair.kind === 'work'
        ? pair.workProfiles === 'live'
        : pair.friend === 'live' && pair.a.ready && pair.b.ready && pair.a.sheet && pair.b.sheet
      if (!shared) { return [] }
      const other = row.hostId === userId ? row.guestId : row.hostId
      return [{ id, other, revision: row.revision, expires: row.expiresAt.getTime() }]
    })
  }
  const before = await links()
  if (
    before.length !== linkIds.length
    || new Set([userId, ...before.map((item) => item.other)]).size !== linkIds.length + 1
  ) {
    return unavailable
  }
  const [self, ...profiles] = await Promise.all([current(userId), ...before.map(({ other }) => current(other))])
  // После потенциально долгого подсчёта повторяем проверку всех связей одним запросом.
  const after = await links()
  if (
    after.length !== linkIds.length
    || after.some(({ other, revision }, i) => other !== before[i].other || revision !== before[i].revision)
  ) { return unavailable }
  return {
    status: 'team',
    self: self.scores,
    contacts: linkIds.map((id, i) => ({ id, scores: profiles[i].scores })),
    expires: Math.min(...after.map(({ expires }) => expires)),
  } as const
}

export async function roomAction(input: Request) {
  const session = await getSession()
  if (!session?.user.id) { return { status: 'login' } as const }
  const parsed = request.safeParse(input)
  const failed = { status: 'unavailable' } as const
  if (!parsed.success) { return failed }
  const req = parsed.data
  const userId = session.user.id
  if (req.viewer !== undefined && req.viewer !== userId) { return { status: 'changedAccount' } as const }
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
    if (!req.poll) {
      // Истёкшие записи удаляются при первом открытии списка, даже если их авторы больше не заходят.
      await rooms.deleteMany({ where: { expiresAt: { lte: new Date() } } })
    }
    const invitation = req.token
      ? await rooms.findFirst({
        where: { inviteHash: digest(req.token), guestId: null, hostId: { not: userId }, expiresAt: { gt: new Date() } },
        select: { state: true, expiresAt: true, host: names },
      })
      : null
    const rows = await rooms.findMany({
      where: member,
      orderBy: [{ expiresAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        expiresAt: true,
        hostId: true,
        guestId: true,
        state: true,
        host: names,
        guest: names,
        hostLabels: true,
        guestLabels: true,
      },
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
      profiles: grantsProfiles(pair),
      ...(pair.temporary && { temporary: true as const }),
      ...(!guestId && pair.friend === 'a' && { inviteFriend: true as const }),
      ...(!guestId && pair.workProfiles === 'a' && { inviteWorkProfiles: true as const }),
    }))
    const contacts = new Map<
      string,
      { name: string; roles: typeof summaries; contactKey: string; labels?: ContactLabel[] }
    >()
    for (const [i, { hostId, guestId, pair, host, guest, hostLabels, guestLabels }] of entries.entries()) {
      if (!guestId) { continue }
      const otherId = hostId === userId ? guestId : hostId
      const entry = contacts.get(otherId) ?? {
        name: '',
        roles: [],
        contactKey: contactKey(userId, otherId),
        labels: contactLabels.filter((label) => (hostId === userId ? hostLabels : guestLabels).includes(label)),
      }
      // Имя доступно при обмене профилями. В старом рабочем отчёте остаётся знакомый код.
      if (!entry.name && grantsProfiles(pair)) {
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
          ...(invite.temporary && { temporary: true as const }),
          ...(invite.kind === 'work' && invite.workProfiles === 'a'
            && { workProfiles: true as const, name: display(invitation.host.name) }),
          kind: invite.kind,
          expires: invitation.expiresAt.getTime(),
        }
        : null,
      rooms: summaries,
      contacts: [...contacts.values()].map((entry) => ({
        ...entry,
        primaryId: (entry.roles.find((r) => r.profiles) ?? entry.roles[0]).id,
      })),
      requests: entries.flatMap(({ hostId, guestId, pair, id }) =>
        guestId && pair.workProfiles === (hostId === userId ? 'b' : 'a') ? [{ id, code: pair.code }] : []
      ),
    } as const
  }
  if (req.op === 'invite' || req.op === 'create') {
    if (
      req.op === 'create' && ((req.friend && req.kind === 'work') || (req.workProfiles && req.kind !== 'work'))
    ) { return failed }
    if (await rooms.count({ where: member }) >= 10) { return { status: 'limit' } as const }
    const token = randomBytes(32).toString('base64url')
    const state = createState(req.op === 'invite' ? 'friends' : req.kind, randomInt(100000, 1000000).toString())
    if (req.op === 'invite' || req.friend) { state.friend = 'a' }
    if (req.op === 'invite' && req.access === 'temporary') { state.temporary = true }
    if (req.op === 'create' && req.workProfiles) { state.workProfiles = 'a' }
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
    if (Boolean(pair.friend) !== Boolean(req.friend) || pair.temporary !== req.temporary) { return failed }
    // Старое приглашение в рабочую комнату не даёт согласия на показ профилей.
    if ((pair.kind === 'work' && pair.workProfiles === 'a') !== Boolean(req.workProfiles)) { return failed }
    const next = req.friend
      ? change(pair, 'b', { type: 'friend' }, Date.now())
      : req.workProfiles
      ? change(pair, 'b', { type: 'workProfiles', enabled: true }, Date.now())
      : pair
    if (!next) { return failed }
    const key = req.friend ? friendshipKey(row.hostId, userId) : null
    return withParticipants(row.hostId, userId, async (locked) => {
      const expiresAt = { gt: new Date() }
      const pending = { id: row.id, inviteHash, guestId: null, hostId: row.hostId, expiresAt }
      const existing = await locked.findMany({
        where: { ...between(row.hostId, userId), expiresAt },
        orderBy: [{ expiresAt: 'desc' }, { id: 'asc' }],
        select: { id: true, state: true, hostId: true, hostLabels: true, guestLabels: true },
      })
      if (key) {
        // Не продлеваем временный обмен и не раскрываем результаты по старой анкете.
        const current = existing.find((r) => grantsProfiles(JSON.parse(r.state) as Pair))
        if (current) {
          const { count } = await locked.deleteMany({ where: pending })
          return count ? { status: 'joined' as const, id: current.id } : failed
        }
        await locked.deleteMany({ where: { inviteHash: key, expiresAt: { lte: expiresAt.gt } } })
      }
      // Пока жив хотя бы один обмен, новая комната принадлежит тому же контакту.
      // Отправитель новой ссылки мог быть получателем старой.
      const prior = existing[0]
      const reversed = prior && prior.hostId !== row.hostId
      const { count } = await locked.updateMany({
        where: pending,
        data: {
          guestId: userId,
          ...(prior && {
            hostLabels: reversed ? prior.guestLabels : prior.hostLabels,
            guestLabels: reversed ? prior.hostLabels : prior.guestLabels,
          }),
          inviteHash: key,
          ...((req.friend || req.workProfiles) && { state: JSON.stringify(next) }),
          ...(req.friend && !pair.temporary && { expiresAt: persistent }),
          revision: { increment: 1 },
        },
      })
      return count ? { status: 'joined' as const, id: row.id } : failed
    })
  }
  const where = { ...member, id: req.id }
  if (req.op === 'removeContact' || req.op === 'labels') {
    const row = await rooms.findFirst({ where, select: { hostId: true, guestId: true } })
    if (!row?.guestId) { return failed }
    const other = row.hostId === userId ? row.guestId : row.hostId
    return withParticipants(userId, other, async (locked) => {
      const pair = between(userId, other)
      const expiresAt = { gt: new Date() }
      if (
        !await locked.findFirst({ where: { ...pair, id: req.id, expiresAt }, select: { id: true } })
      ) { return failed }
      if (req.op === 'labels') {
        // При смене основной комнаты метки остаются у владельца. Общее состояние и версия отчёта не меняются.
        await locked.updateMany({
          where: { hostId: userId, guestId: other, expiresAt },
          data: { hostLabels: req.labels },
        })
        await locked.updateMany({
          where: { hostId: other, guestId: userId, expiresAt },
          data: { guestLabels: req.labels },
        })
        return { status: 'labelsSaved' } as const
      }
      await locked.deleteMany({ where: pair })
      return { status: 'closed' } as const
    })
  }
  if (req.op === 'close') {
    const { count } = await rooms.deleteMany({
      where: req.pending ? { ...where, hostId: userId, guestId: null } : where,
    })
    if (req.pending && !count) { return { status: 'refresh' } as const }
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
    const row = await rooms.findFirst({
      where,
      select: { id: true, hostId: true, guestId: true, state: true, revision: true, expiresAt: true },
    })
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
        const unexpired = { gt: new Date() }
        if (
          !await rooms.findFirst({
            where: { ...where, expiresAt: unexpired, revision: row.revision },
            select: { id: true },
          })
        ) { continue }
        if (
          workProfiles && friendship && pair.workProfiles !== 'live'
          && !await rooms.findFirst({
            where: { ...member, expiresAt: unexpired, id: friendship.id },
            select: { id: true },
          })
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
        ...(row.guestId && { contactKey: contactKey(userId, host ? row.guestId : row.hostId) }),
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
    const update = (table: typeof rooms) =>
      table.updateMany({
        where: { ...where, revision: row.revision, expiresAt: { gt: new Date() } },
        data: {
          ...(key && { expiresAt: persistent, inviteHash: key }),
          ...(revoke && { instructionPlan: null }),
          state: JSON.stringify(next),
          revision: { increment: 1 },
        },
      })
    // Прежнее одобрение не должно возобновляться при следующем обмене.
    const revoke = req.action.type === 'withdraw' || (grantsProfiles(pair) && !grantsProfiles(next))
    const result = revoke
      ? await prisma.$transaction(async (tx) => {
        const saved = await update(tx.togetherRoom)
        if (saved.count) { await tx.instructionPublication.deleteMany({ where: { roomId: row.id } }) }
        return saved
      })
      : key
      ? await connect(key, () => update(rooms))
      : await update(rooms)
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
