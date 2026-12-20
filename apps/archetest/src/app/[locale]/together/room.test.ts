// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { BANK_SCORING_DATA } from '../_lib/scoring-core'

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
    const questions: string[] = []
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
      const forged = { ...sheet, analysis: true as const, scores: [{ code: 'HUM' as const, score: 78 }] }
      expect((await run({ ...req, action: { type: 'share', sheet: forged } })).status).toBe('unavailable')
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
      const sharedWork = await run({ op: 'create', kind: 'work', workProfiles: true })
      if (sharedWork.status !== 'created') { throw Error(sharedWork.status) }
      actor = guest
      expect(await run({ op: 'join', token: work.token, workProfiles: true })).toMatchObject({ status: 'unavailable' })
      expect(await run({ op: 'join', token: sharedWork.token })).toMatchObject({ status: 'unavailable' })
      expect(await run({ op: 'join', token: sharedWork.token, workProfiles: true })).toMatchObject({ status: 'joined' })
      expect(await run({ op: 'open', id: sharedWork.id })).toMatchObject({
        report: { workProfiles: 'live' },
        workScores: { mine: { scores: [] }, other: { scores: [] } },
      })
      await run({ op: 'close', id: sharedWork.id })
      expect((await run({ op: 'join', token: work.token })).status).toBe('joined')
      expect(await run({ op: 'list', token: work.token })).toMatchObject({
        invitation: null,
        rooms: [{ kind: 'work' }],
      })
      const write = { ...req, host: false, id: work.id }
      expect((await run({ ...write, action: { type: 'share', sheet: { ...sheet, guesses: sheet.answers } } })).status)
        .toBe('unavailable')
      expect((await run(write)).status).toBe('saved')
      const openWork = { op: 'open', id: work.id } as const
      expect(await run(openWork)).not.toHaveProperty('workScores')
      expect((await run({ ...write, revision: 2, action: { type: 'workProfiles', enabled: true } })).status).toBe(
        'saved',
      )
      expect(await run(openWork)).not.toHaveProperty('workScores')
      actor = host
      expect(await run({ op: 'notices' })).toEqual({ status: 'notices', count: 1 })
      expect(await run({ op: 'list' })).toMatchObject({ requests: [{ id: work.id }] })
      expect(
        (await run({
          ...write,
          host: true,
          revision: 2,
          action: { type: 'workProfiles', enabled: true },
        })).status,
      ).toBe('saved')
      expect(await run(openWork)).toMatchObject({ workScores: { mine: { scores: [] }, other: { scores: [] } } })
      expect(await run({ op: 'notices' })).toEqual({ status: 'notices', count: 0 })
      expect(
        (await run({
          ...write,
          host: true,
          revision: 4,
          action: { type: 'workProfiles', enabled: false },
        })).status,
      ).toBe('saved')
      expect(await run(openWork)).not.toHaveProperty('workScores')
      actor = host
      const friend = await run({ op: 'create', kind: 'friends', friend: true })
      if (friend.status !== 'created') { throw Error(friend.status) }
      actor = guest
      expect((await run({ op: 'join', token: friend.token })).status).toBe('unavailable')
      expect((await run({ op: 'join', token: friend.token, friend: true })).status).toBe('joined')
      const open = { op: 'open', id: friend.id } as const
      expect((await run({ ...open, knownRevision: 1, viewer: guest })).status).toBe('unchanged')
      expect((await run({ ...open, knownRevision: 1, viewer: host })).status).toBe('room')
      const duplicate = await run({ op: 'create', kind: 'friends', friend: true })
      if (duplicate.status !== 'created') { throw Error(duplicate.status) }
      actor = host
      expect((await run({ op: 'join', token: duplicate.token, friend: true })).status).toBe('duplicate')
      actor = guest
      await run({ op: 'close', id: duplicate.id })
      expect(await run(open)).toMatchObject({ report: { friend: 'live', other: { scores: [] } } })
      const session = await db.quizSession.create({ data: { userId: host, seed: 42, questionBankVersion: 4 } })
      const rows = Object.entries(BANK_SCORING_DATA.perQuestionMax).filter(([, scores]) => scores.SZD > 0).slice(0, 12)
      for (const [n, scores] of rows) {
        const id = 'friend-test-' + crypto.randomUUID()
        questions.push(id)
        await db.quizQuestion.create({
          data: {
            id,
            scenario: 'Тест',
            scenarioEn: 'Test',
            sortOrder: Number(n) - 1,
            options: JSON.stringify([{ scoring: { SZD: scores.SZD } }, { scoring: { SZD: 0 } }]),
          },
        })
        await db.quizAnswer.create({
          data: { questionId: id, sessionId: session.id, questionIndex: Number(n), selectedOption: 0 },
        })
      }
      expect(await run(open)).toMatchObject({
        report: { other: { scores: expect.arrayContaining([{ code: 'SZD', score: 100 }]) } },
      })
      expect(await run(openWork)).toMatchObject({
        workScores: { other: { scores: expect.arrayContaining([{ code: 'SZD', score: 100 }]) } },
      })
      expect(await run({ op: 'list' })).toMatchObject({
        contacts: [{ roles: [{ kind: 'friends' }, { kind: 'work' }] }],
      })
      await db.quizAnswer.updateMany({ where: { sessionId: session.id }, data: { selectedOption: 1 } })
      expect(await run(open)).toMatchObject({
        report: { other: { scores: expect.arrayContaining([{ code: 'SZD', score: 0 }]) } },
      })
      expect((await db.togetherRoom.findUnique({ where: { id: friend.id } }))?.state).not.toContain('scores')
      actor = stranger
      expect((await run(open)).status).toBe('unavailable')
      actor = host
      await run({ op: 'close', id: friend.id })
      actor = guest
      expect((await run(open)).status).toBe('unavailable')
      expect(await run(openWork)).not.toHaveProperty('workScores')
      actor = host
      const old = await run({ op: 'create', kind: 'home' })
      if (old.status !== 'created') { throw Error(old.status) }
      actor = guest
      await run({ op: 'join', token: old.token })
      const upgrade = { op: 'write', id: old.id, revision: 1, host: false, action: { type: 'friend' } } as const
      expect((await run(upgrade)).status).toBe('saved')
      actor = host
      expect(await run({ op: 'open', id: old.id })).toMatchObject({ report: { friend: 'b', other: null } })
      expect((await run({ ...upgrade, host: true })).status).toBe('saved')
      expect(await run({ op: 'open', id: old.id })).toMatchObject({ report: { friend: 'live', other: { scores: [] } } })
      await run({ op: 'close', id: old.id })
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
      await db.quizQuestion.deleteMany({ where: { id: { in: questions } } })
      actor = ''
    }
  }, 20000)
})
