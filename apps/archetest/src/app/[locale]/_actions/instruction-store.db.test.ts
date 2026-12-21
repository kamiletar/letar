// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { InstructionRequest, InstructionScope } from '../_lib/instruction-store'
import { createState } from '../together/model'

let actor = ''
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/lib/auth', () => ({
  auth: {
    api: {
      getSession: async ({ query }: { query?: { disableCookieCache: boolean } }) =>
        query?.disableCookieCache && actor ? { user: { id: actor } } : null,
    },
  },
}))

const scope: InstructionScope = { locale: 'ru', audience: 'close', source: 'cumulative' }
const draft = {
  op: 'save',
  ...scope,
  signature: '4.1.1abcdef2',
  decisions: {
    help: { status: 'edited', text: 'Побудь рядом' },
    reply: { status: 'confirmed', text: 'Позже' },
    meaning: { status: 'dismissed' },
    avoid: { status: 'edited', text: 'Приватно', included: false },
  },
  expectedId: null,
} as const

async function run(input: InstructionRequest) {
  const { instructionAction } = await import('./instruction.action')
  return instructionAction(input)
}

const uri = process.env.DATABASE_URL && new URL(process.env.DATABASE_URL)
const local = uri && ['127.0.0.1', 'localhost'].includes(uri.hostname)
  && (uri.pathname === '/archetest_ci'
    || (uri.pathname === '/archetest_test' && process.env.ARCHETEST_CONTACTS_DB_TEST === '1'))

describe.skipIf(!local)('личные редакции в PostgreSQL', () => {
  const ids: string[] = []
  let a: string, b: string, c: string, roomId: string
  beforeEach(async () => {
    const { prisma } = await import('@/lib/db')
    for (const name of ['Аня', 'Саша', 'Лена']) {
      const { id } = await prisma.user.create({ data: { name, email: crypto.randomUUID() + '@example.test' } })
      ids.push(id)
    }
    ;[a, b, c] = ids
    actor = a
    const room = await prisma.togetherRoom.create({
      data: {
        hostId: a,
        guestId: b,
        expiresAt: new Date(Date.now() + 60000),
        state: JSON.stringify({ ...createState('friends', '123456'), friend: 'live' }),
      },
    })
    roomId = room.id
  })
  afterEach(async () => {
    const { prisma } = await import('@/lib/db')
    await prisma.user.deleteMany({ where: { id: { in: ids } } })
    ids.length = 0
    actor = ''
  })

  it('закрывает черновик даже для контакта с доступом к профилю', async () => {
    const { getEnhancedPrisma } = await import('@/lib/db')
    const saved = await run({ ...draft, viewer: a })
    if (saved.status !== 'saved') { throw Error(saved.status) }
    const id = saved.revision.id
    for (const viewer of [b, c]) {
      actor = viewer
      expect(await run({ op: 'list', ...scope, viewer })).toMatchObject({ status: 'list', revisions: [] })
      expect(await run({ ...draft, viewer, expectedId: id })).toMatchObject({ status: 'conflict' })
      expect(await run({ op: 'delete', ...scope, viewer, expectedId: id })).toMatchObject({ status: 'conflict' })
      expect(await run({ op: 'list', ...scope, viewer: a })).toMatchObject({ status: 'changedAccount' })
    }
    actor = ''
    expect(await run({ op: 'list', ...scope, viewer: a })).toMatchObject({ status: 'login' })
    for (
      const user of [null, { id: a, roles: ['USER'] as const }, { id: b, roles: ['USER'] as const }, {
        id: c,
        roles: ['ADMIN'] as const,
      }]
    ) {
      const db = getEnhancedPrisma(user && { id: user.id, roles: [...user.roles] })
      expect(await db.instructionRevision.findUnique({ where: { id } })).toBeNull()
      expect(await db.instructionRevision.deleteMany({ where: { id } })).toEqual({ count: 0 })
    }
    actor = a
    expect(await run({ op: 'list', ...scope, viewer: a })).toMatchObject({ revisions: [saved.revision] })
  })

  it('AT-239 · разделяет главы и старые строки, закрепляет точный снимок для контакта до замены или отзыва', async () => {
    const make = (text: string) => ({
      changes: { text: { quiet: text }, hidden: [] },
      snapshot: [{ topic: 'quiet' as const, lines: ['Тишина', text] }],
    })
    const guide = { ...scope, viewer: a, op: 'guideSave', expectedId: null, data: make('Время подумать') } as const
    const privateVersion = await run({ ...guide, audience: 'self', data: make('Только для меня') })
    const first = await run(guide)
    if (first.status !== 'guideSaved' || privateVersion.status !== 'guideSaved') { throw Error(first.status) }
    expect(await run({ op: 'list', viewer: a, ...scope })).toMatchObject({ revisions: [] })
    expect(await run({ ...draft, viewer: a })).toMatchObject({ status: 'saved' })
    expect(await run({ op: 'guideList', viewer: a, ...scope })).toMatchObject({ versions: [first.version] })
    expect(await run({ op: 'guideList', viewer: a, ...scope, audience: 'work' })).toMatchObject({ versions: [] })
    const publish = { op: 'publish', roomId, version: 0, viewer: a, expectedId: null } as const
    expect(await run({ ...publish, revisionId: privateVersion.version.id })).toMatchObject({ status: 'unavailable' })
    actor = b
    expect(await run({ ...publish, viewer: b, revisionId: first.version.id })).toMatchObject({ status: 'unavailable' })
    actor = a
    const sent = await run({ ...publish, revisionId: first.version.id })
    if (sent.status !== 'published') { throw Error(sent.status) }
    const next = await run({ ...guide, expectedId: first.version.id, data: make('Новый текст') })
    if (next.status !== 'guideSaved') { throw Error(next.status) }
    actor = c
    expect(await run({ op: 'read', viewer: c, roomId })).toMatchObject({ status: 'unavailable' })
    actor = b
    const read = { op: 'read', viewer: b, roomId } as const
    expect(await run(read)).toMatchObject({ publication: { lines: ['Тишина', 'Время подумать'] } })
    actor = a
    const replace = { ...publish, expectedId: sent.outgoing.id, version: 1 }
    expect(await run({ ...replace, revisionId: first.version.id })).toMatchObject({ status: 'conflict' })
    const replacement = await run({ ...replace, revisionId: next.version.id })
    if (replacement.status !== 'published') { throw Error(replacement.status) }
    actor = b
    expect(await run(read)).toMatchObject({ publication: { lines: ['Тишина', 'Новый текст'] } })
    actor = a
    expect(await run({ op: 'revoke', viewer: a, roomId, expectedId: replacement.outgoing.id })).toMatchObject({
      status: 'revoked',
    })
    actor = b
    expect(await run(read)).toMatchObject({ publication: null })
  })

  it('первый из двух запросов выигрывает, восстановление добавляет версию, удаление проверяет область и последнюю запись', async () => {
    const save = { ...draft, viewer: a }
    const list = { op: 'list', ...scope, viewer: a } as const
    const initial = await Promise.all([run(save), run(save)])
    expect(initial.map((r) => r.status).sort()).toEqual(['conflict', 'saved'])
    const first = initial.find((r) => r.status === 'saved')!.revision
    expect(first).toMatchObject({ decisions: draft.decisions, signature: draft.signature })
    const edits = await Promise.all(
      [{}, { help: { status: 'dismissed' as const } }].map((decisions) =>
        run({ ...save, expectedId: first.id, decisions, signature: '5.1.0000aaaa' })
      ),
    )
    expect(edits.map((r) => r.status).sort()).toEqual(['conflict', 'saved'])
    const second = edits.find((r) => r.status === 'saved')!.revision
    const restored = await run({ ...save, expectedId: second.id, decisions: first.decisions })
    if (restored.status !== 'saved') { throw Error(restored.status) }
    expect(restored.revision.id).not.toEqual(first.id)
    expect(await run(list)).toMatchObject({ revisions: [restored.revision, second, first] })
    const otherScopes = [{ locale: 'en' }, { source: 'session' }, { audience: 'work' }] as const
    for (const other of otherScopes) {
      expect(await run({ ...list, ...other })).toMatchObject({ revisions: [] })
      expect(await run({ ...save, ...other })).toMatchObject({ status: 'saved' })
    }
    const remove = { op: 'delete', ...scope, viewer: a } as const
    expect(await run({ ...remove, expectedId: second.id })).toMatchObject({ status: 'conflict' })
    expect(await run({ ...remove, expectedId: restored.revision.id })).toEqual({ status: 'deleted' })
    expect(await run({ ...save, expectedId: restored.revision.id })).toMatchObject({ status: 'conflict' })
    expect(await run(list)).toMatchObject({ revisions: [] })
    for (const other of otherScopes) {
      expect(await run({ ...list, ...other })).toMatchObject({ revisions: [{ decisions: draft.decisions }] })
    }
  })

  it('показывает второй стороне только выбранные строки закреплённой версии, отзывает и не принимает повтор запроса', async () => {
    const { getEnhancedPrisma, prisma } = await import('@/lib/db')
    const save = { ...draft, viewer: a }
    const saved = await run(save)
    if (saved.status !== 'saved') { throw Error(saved.status) }
    const revisionId = saved.revision.id
    const publish = { op: 'publish', roomId, revisionId, version: 0, expectedId: null, viewer: a } as const
    const read = { op: 'read', roomId, viewer: b } as const
    const list = { op: 'list', ...scope, viewer: a } as const
    actor = b
    expect(await run(read)).toEqual({ status: 'read', outgoing: null, publication: null })
    expect(await run({ ...publish, viewer: b })).toMatchObject({ status: 'unavailable' })
    actor = a
    expect(await run(list)).toMatchObject({ contacts: [{ roomId, name: 'Саша', version: 0, outgoing: null }] })
    for (const extra of [{ lines: ['Изменённый текст'] }, { version: undefined }, { host: false }]) {
      expect(await run({ ...publish, ...extra } as InstructionRequest)).toMatchObject({ status: 'unavailable' })
    }
    const pair = await Promise.all([run(publish), run(publish)])
    expect(pair.map((r) => r.status).sort()).toEqual(['conflict', 'published'])
    const { outgoing } = pair.find((r) => r.status === 'published')!
    const publication = { id: outgoing.id, lines: ['Побудь рядом', 'Позже'] }
    expect(outgoing).toEqual({ ...publication, revisionId })
    const revoke = { op: 'revoke', roomId, viewer: a, expectedId: outgoing.id } as const
    const next = await run({
      ...save,
      expectedId: revisionId,
      decisions: { avoid: { status: 'edited', text: 'Другая' } },
    })
    if (next.status !== 'saved') { throw Error(next.status) }
    expect(await run(list)).toMatchObject({ contacts: [{ version: 1, outgoing }] })
    expect(await run({ ...read, viewer: a })).toEqual({ status: 'read', publication: null, outgoing: publication })
    actor = c
    expect(await run({ ...read, viewer: c })).toMatchObject({ status: 'unavailable' })
    actor = b
    expect(await run(read)).toEqual({ status: 'read', publication, outgoing: null })
    expect(await run({ ...revoke, viewer: b })).toMatchObject({ status: 'conflict' })
    expect(await run({ ...list, viewer: b })).toEqual({
      status: 'list',
      revisions: [],
      contacts: [{ roomId, code: '123456', name: 'Аня', version: 1, outgoing: null }],
    })
    const client = getEnhancedPrisma({ id: b, roles: ['USER'] })
    expect(await client.instructionPublication.findMany({ where: { roomId } })).toEqual([])
    actor = a
    const update = { ...publish, expectedId: outgoing.id, version: 1 }
    expect(await run(update)).toMatchObject({ status: 'conflict' })
    const refreshed = await run({ ...update, revisionId: next.revision.id })
    if (refreshed.status !== 'published') { throw Error(refreshed.status) }
    expect(await run(revoke)).toMatchObject({ status: 'conflict' })
    actor = b
    expect(await run(read)).toEqual({
      status: 'read',
      publication: { id: refreshed.outgoing.id, lines: ['Другая'] },
      outgoing: null,
    })
    actor = a
    expect(await run({ ...revoke, expectedId: refreshed.outgoing.id })).toEqual({ status: 'revoked' })
    expect(await run({ ...publish, revisionId: next.revision.id })).toMatchObject({ status: 'conflict' })
    expect(await prisma.togetherRoom.count({ where: { id: roomId } })).toBe(1)
    actor = b
    expect(await run(read)).toEqual({ status: 'read', publication: null, outgoing: null })
  })

  it('две публикации независимы, скрытые строки не заменяют переданный текст', async () => {
    async function share(viewer: string, version: number, text: string) {
      actor = viewer
      const saved = await run({
        ...draft,
        viewer,
        decisions: {
          reply: { status: 'edited', text },
          avoid: { status: 'confirmed', text: 'Не выбрано', included: false },
        },
      })
      if (saved.status !== 'saved') { throw Error(saved.status) }
      const revisionId = saved.revision.id
      const sent = await run({ op: 'publish', roomId, viewer, revisionId, version, expectedId: null })
      if (sent.status !== 'published') { throw Error(sent.status) }
      return { revisionId, publicText: { id: sent.outgoing.id, lines: [text] } }
    }
    const first = await share(a, 0, 'Хочу тишины')
    const second = await share(b, 1, 'Можно вернуться завтра?')
    const read = { op: 'read', roomId, viewer: b } as const
    const both = { status: 'read', publication: first.publicText, outgoing: second.publicText }
    expect(await run(read)).toEqual(both)
    const empty = await run({ ...draft, viewer: b, decisions: {}, expectedId: second.revisionId })
    if (empty.status !== 'saved') { throw Error(empty.status) }
    expect(
      await run({
        op: 'publish',
        roomId,
        viewer: b,
        version: 2,
        expectedId: second.publicText.id,
        revisionId: empty.revision.id,
      }),
    ).toMatchObject({ status: 'unavailable' })
    expect(await run(read)).toEqual(both)
    expect(await run({ op: 'revoke', roomId, viewer: b, expectedId: second.publicText.id })).toEqual({
      status: 'revoked',
    })
    actor = a
    expect(await run({ ...read, viewer: a })).toEqual({ status: 'read', publication: null, outgoing: first.publicText })
  })

  it('при изменении основной комнаты сохраняет возможность отзыва, удаление истории закрывает прежний текст', async () => {
    const { prisma } = await import('@/lib/db')
    actor = b
    const saved = await run({ ...draft, viewer: b })
    if (saved.status !== 'saved') { throw Error(saved.status) }
    const publish = {
      op: 'publish',
      roomId,
      revisionId: saved.revision.id,
      viewer: b,
      expectedId: null,
      version: 0,
    } as const
    const sent = await run(publish)
    if (sent.status !== 'published') { throw Error(sent.status) }
    const work = await prisma.togetherRoom.create({
      data: {
        hostId: b,
        guestId: a,
        expiresAt: new Date(Date.now() + 120000),
        state: JSON.stringify({ ...createState('work', '654321'), workProfiles: 'live' }),
      },
    })
    const list = { op: 'list', ...scope, viewer: b } as const
    expect(await run(list)).toMatchObject({
      contacts: [{ roomId: work.id, code: '654321', outgoing: null }, {
        roomId,
        code: '123456',
        legacy: true,
        outgoing: sent.outgoing,
      }],
    })
    expect(await run({ ...publish, expectedId: sent.outgoing.id, version: 1 })).toMatchObject({ status: 'conflict' })
    expect(await run({ op: 'revoke', roomId, viewer: b, expectedId: sent.outgoing.id })).toEqual({ status: 'revoked' })
    expect(await run(list)).toMatchObject({ contacts: [{ roomId: work.id }] })
    expect(await run({ ...publish, roomId: work.id })).toMatchObject({ status: 'published' })
    expect(await run({ op: 'delete', viewer: b, ...scope, expectedId: saved.revision.id })).toEqual({
      status: 'deleted',
    })
    actor = a
    expect(await run({ op: 'read', roomId: work.id, viewer: a })).toEqual({
      status: 'read',
      outgoing: null,
      publication: null,
    })
  })

  it('согласие относится к одному сценарию, контексту и паре версий с обеих сторон', async () => {
    const { prisma } = await import('@/lib/db')
    const read = { op: 'read', viewer: a, roomId, kind: 'friends' } as const
    const agree = { ...read, op: 'agree', publicationId: null, outgoingId: null, agree: true } as const
    expect(await run(agree)).toMatchObject({ status: 'conflict' })
    expect(await run(read)).toEqual({ status: 'read', publication: null, outgoing: null })
    async function send(viewer: string) {
      actor = viewer
      const saved = await run({ ...draft, viewer })
      if (saved.status !== 'saved') { throw Error(saved.status) }
      const room = await prisma.togetherRoom.findUniqueOrThrow({ where: { id: roomId } })
      const sent = await run({
        op: 'publish',
        roomId,
        viewer,
        revisionId: saved.revision.id,
        version: room.revision,
        expectedId: null,
      })
      if (sent.status !== 'published') { throw Error(sent.status) }
      return sent.outgoing
    }
    const first = await send(a)
    const firstOnly = { ...agree, outgoingId: first.id }
    expect(await run(firstOnly)).toEqual({ status: 'agreed', plan: { mine: true, theirs: false } })
    expect(await run({ ...read, kind: 'work' })).not.toHaveProperty('plan')
    actor = c
    expect(await run({ ...firstOnly, viewer: c })).toMatchObject({ status: 'unavailable' })
    actor = b
    const guest = { ...agree, viewer: b, publicationId: first.id }
    expect(await run({ ...read, viewer: b })).toMatchObject({ plan: { mine: false, theirs: true } })
    expect(await run(guest)).toEqual({ status: 'agreed', plan: { mine: true, theirs: true } })
    const working = { ...guest, kind: 'work' } as const
    expect(await run(working)).toEqual({ status: 'agreed', plan: { mine: true, theirs: false } })
    actor = a
    expect(await run(read)).toMatchObject({ plan: { mine: true, theirs: true } })
    expect(await run({ ...read, kind: 'work' })).toMatchObject({ plan: { mine: false, theirs: true } })
    expect(await run({ ...firstOnly, agree: false })).toEqual({ status: 'agreed', plan: { mine: false, theirs: true } })
    const second = await send(b)
    expect(await run(guest)).toMatchObject({ status: 'conflict' })
    expect(await run({ ...read, viewer: b })).not.toHaveProperty('plan')
    expect(await run({ ...guest, outgoingId: second.id })).toMatchObject({
      status: 'agreed',
      plan: { mine: true, theirs: false },
    })
    actor = a
    expect(await run(firstOnly)).toMatchObject({ status: 'conflict' })
    expect(await run({ ...firstOnly, publicationId: second.id })).toMatchObject({
      status: 'agreed',
      plan: { mine: true, theirs: true },
    })
    actor = b
    expect(await run({ op: 'delete', ...scope, viewer: b, expectedId: second.revisionId })).toEqual({
      status: 'deleted',
    })
    expect((await prisma.togetherRoom.findUniqueOrThrow({ where: { id: roomId } })).instructionPlan).toBeNull()
    actor = a
    expect(await run(read)).not.toHaveProperty('plan')
    expect(await run({ ...read, kind: 'work' })).not.toHaveProperty('plan')
    expect(await run(firstOnly)).toMatchObject({ status: 'agreed', plan: { mine: true, theirs: false } })
    expect(await run({ op: 'revoke', viewer: a, roomId, expectedId: first.id })).toEqual({ status: 'revoked' })
    expect(await run(firstOnly)).toMatchObject({ status: 'conflict' })
    expect(await run(read)).toEqual({ status: 'read', publication: null, outgoing: null })
  })

  it('закрывает доступ при отзыве обмена, истечении, удалении и повторном добавлении контакта', async () => {
    const { prisma } = await import('@/lib/db')
    const saved = await run({ ...draft, viewer: a })
    if (saved.status !== 'saved') { throw Error(saved.status) }
    const publish = {
      op: 'publish',
      roomId,
      viewer: a,
      revisionId: saved.revision.id,
      version: 0,
      expectedId: null,
    } as const
    expect(await run(publish)).toMatchObject({ status: 'published' })
    const read = { op: 'read', roomId, viewer: b } as const
    actor = b
    const state = createState('friends', '123456')
    await prisma.togetherRoom.update({ where: { id: roomId }, data: { state: JSON.stringify(state) } })
    expect(await run(read)).toMatchObject({ status: 'unavailable' })
    const live = JSON.stringify({ ...state, friend: 'live' })
    await prisma.togetherRoom.update({ where: { id: roomId }, data: { state: live, expiresAt: new Date(0) } })
    expect(await run(read)).toMatchObject({ status: 'unavailable' })
    // Фоновая очистка комнат тоже удаляет истёкшие записи при параллельном тесте.
    await prisma.togetherRoom.deleteMany({ where: { id: roomId } })
    const fresh = await prisma.togetherRoom.create({
      data: { hostId: a, guestId: b, expiresAt: new Date(Date.now() + 60000), state: live },
    })
    expect(await run(read)).toMatchObject({ status: 'unavailable' })
    expect(await run({ ...read, roomId: fresh.id })).toEqual({ status: 'read', publication: null, outgoing: null })
    actor = a
    expect(await run(publish)).toMatchObject({ status: 'unavailable' })
    expect(await run({ ...publish, roomId: fresh.id })).toMatchObject({ status: 'published' })
    await prisma.user.delete({ where: { id: a } })
    actor = b
    expect(await run({ ...read, roomId: fresh.id })).toMatchObject({ status: 'unavailable' })
    expect(await prisma.instructionPublication.count({ where: { roomId: fresh.id } })).toBe(0)
  })
})
