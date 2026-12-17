// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'

let actor = ''
vi.mock(
  '@/lib/auth',
  () => ({
    getSession: async () => actor ? { user: { id: actor } } : null,
    getDbUser: async () => ({ id: actor, roles: ['USER'] }),
  }),
)

describe.skipIf(!process.env.DATABASE_URL)('обмен для двоих в PostgreSQL', () => {
  it('один победитель при двух входах, проверка владельца, срока, версии и удаления', async () => {
    const { roomAction: run } = await import('./room.action')
    const { prisma: db, getEnhancedPrisma } = await import('@/lib/db')
    const ids: string[] = []
    try {
      for (let i = 0; i < 3; i++) {
        const user = await db.user.create({ data: { email: crypto.randomUUID() + '@example.test', roles: ['USER'] } })
        ids.push(user.id)
      }
      const [host, guest, stranger] = ids
      expect(await run({ op: 'list' })).toEqual({ status: 'login' })
      actor = host
      const created = await run({ op: 'create', kind: 'home' })
      if (created.status !== 'created') { throw Error(created.status) }
      const { id, token } = created
      const join = { op: 'join', token } as const
      expect((await run(join)).status).toBe('unavailable')
      expect(await getEnhancedPrisma({ id: host, roles: ['ADMIN'] }).togetherRoom.findMany({ where: { id } })).toEqual(
        [],
      )
      actor = guest
      const preview = await run({ op: 'list', token })
      if (preview.status !== 'list') { throw Error(preview.status) }
      expect(preview.invitation).toEqual({ kind: 'home', expires: expect.any(Number) })
      expect(preview.rooms).toEqual([])
      const results = await Promise.all([run(join), run(join)])
      expect(results.map((x) => x.status).sort()).toEqual(['joined', 'unavailable'])
      actor = stranger
      expect((await run(join)).status).toBe('unavailable')
      expect((await run({ op: 'open', id })).status).toBe('unavailable')
      await run({ op: 'close', id })
      actor = host
      const sheet = { traits: [], answers: Array(11).fill(1), guesses: null }
      const req = { op: 'write', host: true, id, revision: 1, action: { type: 'share', sheet } } as const
      expect((await run({ ...req, action: { type: 'share', sheet: { ...sheet, traits: ['OBC'] } } })).status).toBe(
        'refresh',
      )
      expect((await run(req)).status).toBe('saved')
      expect((await run(req)).status).toBe('changed')
      actor = guest
      const pending = await run({ op: 'open', id })
      expect(pending).toMatchObject({ report: { mine: null, other: null } })
      expect((await run({ ...req, host: false })).status).toBe('saved')
      expect((await run({ op: 'write', id, host: false, revision: 3, action: { type: 'withdraw' } })).status).toBe(
        'saved',
      )
      actor = host
      expect(await run({ op: 'open', id })).toMatchObject({
        viewerId: host,
        report: { ready: false, other: null, generation: 1 },
      })
      expect((await run({ ...req, revision: 3 })).status).toBe('changed')
      await db.togetherRoom.update({ where: { id }, data: { expiresAt: new Date(0) } })
      expect((await run({ op: 'open', id })).status).toBe('unavailable')
      const work = await run({ op: 'create', kind: 'work' })
      if (work.status !== 'created') { throw Error(work.status) }
      actor = guest
      expect((await run({ op: 'join', token: work.token })).status).toBe('joined')
      expect(await run({ op: 'list', token: work.token })).toMatchObject({
        invitation: null,
        rooms: [{ kind: 'work' }],
      })
      const write = { ...req, host: false, id: work.id }
      expect((await run({ ...write, action: { type: 'share', sheet: { ...sheet, guesses: sheet.answers } } })).status)
        .toBe('unavailable')
      expect((await run(write)).status).toBe('saved')
      actor = host
      const second = await run({ op: 'create', kind: 'couple' })
      if (second.status !== 'created') { throw Error(second.status) }
      const replacement = await run({ op: 'replace', id: second.id })
      if (replacement.status !== 'created') { throw Error(replacement.status) }
      actor = guest
      expect((await run({ op: 'join', token: second.token })).status).toBe('unavailable')
      expect(await run({ op: 'list', token: replacement.token })).toMatchObject({ invitation: { kind: 'couple' } })
      actor = host
      await run({ op: 'close', id: second.id })
      expect((await run({ op: 'join', token: replacement.token })).status).toBe('unavailable')
    } finally {
      await db.user.deleteMany({ where: { id: { in: ids } } })
      actor = ''
    }
  }, 20000)
})
