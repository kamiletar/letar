'use server'

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { headers } from 'next/headers'
import { randomUUID } from 'node:crypto'
import { z } from 'zod/v4'
import { allowedGuideTopic, GUIDE_TEXT_LIMIT, guideTopicIds, type GuideVersion } from '../_lib/guide-edits'
import { rowIds } from '../_lib/instruction-draft'
import { readerLines } from '../_lib/instruction-edits'
import type {
  InstructionContact,
  InstructionRequest,
  InstructionResponse,
  InstructionVersion,
} from '../_lib/instruction-store'
import { kind, type Pair } from '../together/model'

const id = z.string().min(1).max(100)
const scope = {
  viewer: id,
  locale: z.enum(['ru', 'en']),
  source: z.enum(['session', 'cumulative']),
  audience: z.enum(['close', 'work']),
}
const decision = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('dismissed') }),
  z.strictObject({
    status: z.enum(['confirmed', 'edited']),
    text: z.string().min(1).max(600).regex(/\S/),
    included: z.boolean().optional(),
  }),
])
const decisions = z.partialRecord(z.enum(rowIds), decision)
const guideScope = { ...scope, audience: z.enum(['self', 'close', 'work']) }
const topic = z.enum(guideTopicIds)
const guideLine = z.string().max(GUIDE_TEXT_LIMIT).regex(/\S/)
const guideData = z.strictObject({
  changes: z.strictObject({
    text: z.partialRecord(topic, guideLine),
    hidden: z.array(topic).max(guideTopicIds.length),
  }),
  snapshot: z.array(z.strictObject({ topic, lines: z.array(guideLine).min(1).max(7) })).max(guideTopicIds.length),
})
const request = z.discriminatedUnion('op', [
  z.strictObject({ ...guideScope, op: z.literal('guideList') }),
  z.strictObject({ ...guideScope, op: z.literal('guideSave'), expectedId: id.nullable(), data: guideData }),
  z.strictObject({ ...scope, op: z.literal('list') }),
  z.strictObject({
    ...scope,
    op: z.literal('save'),
    expectedId: id.nullable(),
    decisions,
    signature: z.string().regex(/^\d{1,10}\.\d{1,10}\.[a-f0-9]{8,64}$/),
  }),
  z.strictObject({ ...scope, op: z.literal('delete'), expectedId: id }),
  z.strictObject({ op: z.literal('read'), viewer: id, roomId: id, kind: kind.optional() }),
  z.strictObject({
    op: z.literal('agree'),
    viewer: id,
    roomId: id,
    kind,
    outgoingId: id.nullable(),
    publicationId: id.nullable(),
    agree: z.boolean(),
  }),
  z.strictObject({
    op: z.literal('publish'),
    viewer: id,
    roomId: id,
    revisionId: id,
    expectedId: id.nullable(),
    version: z.int().nonnegative(),
  }),
  z.strictObject({ op: z.literal('revoke'), viewer: id, roomId: id, expectedId: id }),
])

function failure(status: Extract<InstructionResponse, { success: false }>['status']) {
  return { success: false, status, error: status } as const
}

const newest = [{ createdAt: 'desc' }, { id: 'desc' }] as const
const select = { id: true, signature: true, decisions: true, createdAt: true } as const

function guideVersion(row: { id: string; createdAt: Date; decisions: string }): GuideVersion {
  return { id: row.id, createdAt: row.createdAt.getTime(), ...guideData.parse(JSON.parse(row.decisions)) }
}

function version(row: { id: string; signature: string; decisions: string; createdAt: Date }): InstructionVersion {
  return {
    id: row.id,
    signature: row.signature,
    decisions: decisions.parse(JSON.parse(row.decisions)),
    createdAt: row.createdAt.getTime(),
  }
}

async function revisions(
  req: Extract<InstructionRequest, { locale: string }>,
  ownerId: string,
): Promise<InstructionResponse> {
  const { locale, audience, source } = req
  const isGuide = req.op === 'guideList' || req.op === 'guideSave'
  const where = { ownerId, locale, audience, source: isGuide ? 'guide-' + source : source }
  if (req.op === 'guideList') {
    const rows = await prisma.instructionRevision.findMany({ where, orderBy: [...newest], select })
    return {
      status: 'guideList',
      versions: rows.map(guideVersion),
      contacts: audience === 'self' ? [] : await contacts(ownerId),
    }
  }
  if (req.op === 'guideSave') {
    const { changes, snapshot } = req.data
    const topics = snapshot.map((s) => s.topic)
    if (
      new Set(topics).size !== topics.length || topics.some((key) => changes.hidden.includes(key))
      || [...topics, ...changes.hidden, ...Object.keys(changes.text)].some((key) => !allowedGuideTopic(key, audience))
    ) { return failure('unavailable') }
  }
  if (req.op === 'list') {
    const rows = await prisma.instructionRevision.findMany({ where, orderBy: [...newest], select })
    return { status: 'list', revisions: rows.map(version), contacts: await contacts(ownerId) }
  }

  return prisma.$transaction(async (tx) => {
    // Сериализуем и первую запись, когда в самой истории ещё нечего блокировать.
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${ownerId} FOR UPDATE`
    const latest = await tx.instructionRevision.findFirst({
      where,
      orderBy: [...newest],
      select: { id: true, createdAt: true },
    })
    if ((latest?.id ?? null) !== req.expectedId) { return failure('conflict') }
    if (req.op === 'delete') {
      // Удаление редакции каскадом уберёт публикацию. Сначала закрываем все связанные договорённости.
      await tx.togetherRoom.updateMany({
        where: { publications: { some: { revision: where } } },
        data: { instructionPlan: null, revision: { increment: 1 } },
      })
      await tx.instructionRevision.deleteMany({ where })
      return { status: 'deleted' } as const
    }
    // Порядок должен сохраниться при двух операциях в одной миллисекунде.
    const createdAt = new Date(Math.max(Date.now(), (latest?.createdAt.getTime() ?? 0) + 1))
    const row = await tx.instructionRevision.create({
      data: {
        ...where,
        createdAt,
        signature: req.op === 'guideSave' ? 'guide-v1' : req.signature,
        decisions: JSON.stringify(req.op === 'guideSave' ? req.data : req.decisions),
      },
      select,
    })
    if (req.op === 'guideSave') { return { status: 'guideSaved', version: guideVersion(row) } as const }
    return { status: 'saved', revision: version(row) } as const
  })
}

const displayOrder = { rows: rowIds.map((id) => ({ id })) }
const priority = [{ expiresAt: 'desc' }, { id: 'asc' }] as const
const names = { select: { name: true } } as const
const lines = z.array(guideLine).min(1).max(guideTopicIds.length * 7)
const plans = z.partialRecord(kind, z.strictObject({ key: z.string(), first: z.boolean(), second: z.boolean() }))

function projectPlan(host: boolean, plan: { first: boolean; second: boolean }) {
  return { mine: host ? plan.first : plan.second, theirs: host ? plan.second : plan.first }
}

function activeExchange(room: { state: string; expiresAt: Date }) {
  const pair: Pair = JSON.parse(room.state)
  return room.expiresAt.getTime() > Date.now() && (pair.friend === 'live' || pair.workProfiles === 'live') ? pair : null
}

function view(publication?: { id: string; lines: string }) {
  return publication ? { id: publication.id, lines: lines.parse(JSON.parse(publication.lines)) } : null
}

async function contacts(viewer: string): Promise<InstructionContact[]> {
  const rows = await prisma.togetherRoom.findMany({
    where: { OR: [{ hostId: viewer }, { guestId: viewer }], expiresAt: { gt: new Date() } },
    orderBy: [...priority],
    select: {
      id: true,
      hostId: true,
      guestId: true,
      host: names,
      guest: names,
      revision: true,
      expiresAt: true,
      state: true,
      publications: {
        where: { revision: { ownerId: viewer } },
        select: { id: true, host: true, lines: true, revisionId: true },
      },
    },
  })
  const seen = new Set<string>()
  const result: InstructionContact[] = []
  for (const room of rows) {
    const pair = activeExchange(room)
    if (!room.guestId || !pair) { continue }
    const host = room.hostId === viewer
    const peer = host ? room.guestId : room.hostId
    const publication = room.publications.find((item) => item.host === host)
    // Новый основной обмен не переносит в него текст. Старый доступ можно только отозвать.
    const legacy = seen.has(peer)
    if (legacy && !publication) { continue }
    seen.add(peer)
    const name = host ? room.guest?.name : room.host.name
    result.push({
      roomId: room.id,
      code: pair.code,
      name: name && !name.includes('@') ? name.trim().slice(0, 60) : '',
      version: room.revision,
      ...(legacy && { legacy: true }),
      outgoing: publication ? { ...view(publication)!, revisionId: publication.revisionId } : null,
    })
  }
  return result
}

async function exchange(
  req: Extract<InstructionRequest, { roomId: string }>,
  viewer: string,
): Promise<InstructionResponse> {
  const { roomId } = req
  return prisma.$transaction(async (tx) => {
    if (req.op !== 'read') {
      // Как и при сохранении, сначала блокируем автора.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${viewer} FOR UPDATE`
    }
    // Одновременные чтения совместимы. Отзыв или смена текста дождутся окончания чтения.
    const [locked] = req.op === 'read'
      ? await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "TogetherRoom" WHERE id = ${roomId} AND ("hostId" = ${viewer} OR "guestId" = ${viewer}) FOR SHARE`
      : await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "TogetherRoom" WHERE id = ${roomId} AND ("hostId" = ${viewer} OR "guestId" = ${viewer}) FOR UPDATE`
    if (!locked) { return failure('unavailable') }
    const room = await tx.togetherRoom.findUnique({
      where: { id: locked.id },
      select: { hostId: true, guestId: true, revision: true, state: true, expiresAt: true, instructionPlan: true },
    })
    if (!room?.guestId || !activeExchange(room)) { return failure('unavailable') }
    const host = room.hostId === viewer
    const peer = host ? room.guestId : room.hostId
    if (req.op === 'read' || req.op === 'agree') {
      const publications = await tx.$queryRaw<{ id: string; host: boolean; lines: string }[]>`
        SELECT p.id, p.host, p.lines FROM "InstructionPublication" p
        JOIN "InstructionRevision" r ON p."revisionId" = r.id
        WHERE p."roomId" = ${roomId}
          AND r."ownerId" = CASE WHEN p.host THEN ${room.hostId} ELSE ${room.guestId} END
        FOR SHARE OF p`
      if (room.expiresAt.getTime() <= Date.now()) { return failure('unavailable') }
      const first = view(publications.find((item) => item.host))
      const second = view(publications.find((item) => !item.host))
      const publication = host ? second : first
      const outgoing = host ? first : second
      // Контекст и версия текста соглашения входят в ключ наравне с обеими публикациями.
      const key = JSON.stringify(['pause-v1', req.kind, first?.id ?? null, second?.id ?? null])
      const stored = plans.parse(JSON.parse(room.instructionPlan ?? '{}'))
      const previous = req.kind && stored[req.kind]
      const current = (first || second) && previous?.key === key ? previous : null
      if (req.op === 'agree') {
        if (
          (!first && !second) || req.outgoingId !== (outgoing?.id ?? null)
          || req.publicationId !== (publication?.id ?? null)
        ) {
          return failure('conflict')
        }
        const next = current ?? { key, first: false, second: false }
        if (host) { next.first = req.agree }
        else { next.second = req.agree }
        if (next.first || next.second) { stored[req.kind] = next }
        else { delete stored[req.kind] }
        const updated = await tx.togetherRoom.updateMany({
          where: { id: roomId, revision: room.revision, expiresAt: { gt: new Date() } },
          data: { instructionPlan: Object.keys(stored).length ? JSON.stringify(stored) : null },
        })
        if (!updated.count) { return failure('unavailable') }
        return { status: 'agreed', plan: projectPlan(host, next) } as const
      }
      return {
        status: 'read',
        publication,
        outgoing,
        ...(current && { plan: projectPlan(host, current) }),
      } as const
    }

    const existing = await tx.instructionPublication.findFirst({
      where: { roomId, host, revision: { ownerId: viewer } },
      select: { id: true },
    })
    if ((existing?.id ?? null) !== req.expectedId) { return failure('conflict') }
    let selected: string[] = []
    if (req.op === 'publish') {
      // Версия комнаты не даёт повторить первую публикацию с пустым expectedId после отзыва.
      if (room.revision !== req.version) { return failure('conflict') }
      const rooms = await tx.togetherRoom.findMany({
        where: {
          OR: [{ hostId: viewer, guestId: peer }, { hostId: peer, guestId: viewer }],
          expiresAt: { gt: new Date() },
        },
        orderBy: [...priority],
        select: { id: true, state: true, expiresAt: true },
      })
      if (rooms.find(activeExchange)?.id !== roomId) { return failure('conflict') }
      const source = await tx.instructionRevision.findFirst({
        where: { id: req.revisionId, ownerId: viewer },
        select: { locale: true, audience: true, source: true },
      })
      if (!source || source.audience === 'self') { return failure('unavailable') }
      const current = await tx.instructionRevision.findFirst({
        where: { ...source, ownerId: viewer },
        orderBy: [...newest],
        select: { id: true, decisions: true },
      })
      if (current?.id !== req.revisionId) { return failure('conflict') }
      selected = source.source.startsWith('guide-')
        ? guideData.parse(JSON.parse(current.decisions)).snapshot.flatMap((item) => item.lines)
        : readerLines(displayOrder, decisions.parse(JSON.parse(current.decisions)))
      if (!selected.length) { return failure('unavailable') }
    }
    const changed = await tx.togetherRoom.updateMany({
      where: { id: roomId, revision: room.revision, expiresAt: { gt: new Date() } },
      data: { revision: { increment: 1 }, instructionPlan: null },
    })
    if (!changed.count) { return failure('unavailable') }
    if (existing) { await tx.instructionPublication.delete({ where: { id: existing.id } }) }
    if (req.op === 'revoke') { return { status: 'revoked' } as const }
    const { id } = await tx.instructionPublication.create({
      data: { id: randomUUID(), roomId, host, revisionId: req.revisionId, lines: JSON.stringify(selected) },
      select: { id: true },
    })
    return { status: 'published', outgoing: { id, lines: selected, revisionId: req.revisionId } } as const
  })
}

export async function instructionAction(input: InstructionRequest): Promise<InstructionResponse> {
  try {
    const session = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } })
    if (!session?.user.id) { return failure('login') }
    const parsed = request.safeParse(input)
    if (!parsed.success) { return failure('unavailable') }
    const req = parsed.data
    if (req.viewer !== session.user.id) { return failure('changedAccount') }
    if ('roomId' in req) { return await exchange(req, session.user.id) }
    return await revisions(req, session.user.id)
  } catch {
    // Ошибка драйвера может содержать полный текст редакции.
    return failure('unavailable')
  }
}
