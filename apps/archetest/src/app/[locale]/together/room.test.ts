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
  it('личные метки следуют за контактом при смене основной комнаты и исчезают при удалении', async () => {
    const { roomAction: run } = await import('./room.action')
    const { prisma: db } = await import('@/lib/db')
    const ids: string[] = []
    const unavailable = { status: 'unavailable' }
    try {
      for (const name of ['Аня', 'Саша', 'Лена']) {
        const user = await db.user.create({ data: { name, email: crypto.randomUUID() + '@example.test' } })
        ids.push(user.id)
      }
      const [a, b, c] = ids
      actor = a
      const first = await run({ op: 'create', kind: 'work' })
      if (first.status !== 'created') { throw Error(first.status) }
      const id = first.id
      const write = { op: 'labels' as const, id, viewer: a, labels: ['friend' as const, 'colleague' as const] }
      expect(await run(write)).toEqual(unavailable)
      actor = b
      await run({ op: 'join', token: first.token })
      actor = ''
      expect(await run(write)).toEqual({ status: 'login' })
      actor = c
      expect(await run({ ...write, viewer: c })).toEqual(unavailable)
      actor = b
      expect(await run(write)).toEqual({ status: 'changedAccount' })
      actor = a
      for (
        const invalid of [{ viewer: undefined }, { labels: ['unknown'] }, { labels: ['friend', 'friend'] }, {
          guestLabels: [],
        }]
      ) {
        expect(await run({ ...write, ...invalid } as typeof write)).toEqual(unavailable)
      }
      const before = await run({ op: 'open', id })
      expect(before).toMatchObject({ status: 'room' })
      expect(await run(write)).toEqual({ status: 'labelsSaved' })
      expect(await run({ op: 'open', id })).toEqual(before)
      expect(await run({ op: 'list' })).toMatchObject({
        contacts: [{ labels: write.labels, roles: [{ profiles: false }] }],
      })
      actor = b
      const list = await run({ op: 'list' })
      expect(JSON.stringify(list)).not.toContain('colleague')
      expect(await run({ ...write, viewer: b, labels: ['partner'] })).toEqual({ status: 'labelsSaved' })
      const next = await run({ op: 'invite', access: 'temporary' })
      if (next.status !== 'created') { throw Error(next.status) }
      actor = a
      await run({ op: 'join', token: next.token, friend: true, temporary: true })
      const active = await run({ op: 'list' })
      expect(active).toMatchObject({ contacts: [{ primaryId: next.id, labels: write.labels }] })
      expect(JSON.stringify(active)).not.toContain('partner')
      const room = await run({ op: 'open', id: next.id })
      expect(await run({ ...write, id: next.id, labels: ['colleague'] })).toEqual({ status: 'labelsSaved' })
      actor = b
      expect(await run({ op: 'list' })).toMatchObject({ contacts: [{ labels: ['partner'] }] })
      expect(JSON.stringify(await run({ op: 'open', id: next.id }))).not.toContain('colleague')
      expect(await run({ op: 'notices' })).toEqual({ status: 'notices', count: 0 })
      actor = a
      expect(await run({ op: 'open', id: next.id })).toEqual(room)
      await db.togetherRoom.update({ where: { id: next.id }, data: { expiresAt: new Date(0) } })
      expect(await run({ ...write, id: next.id })).toEqual(unavailable)
      expect(await run({ op: 'list' })).toMatchObject({ contacts: [{ primaryId: id, labels: ['colleague'] }] })
      await run({ op: 'removeContact', id })
      const fresh = await run({ op: 'invite', access: 'ongoing' })
      if (fresh.status !== 'created') { throw Error(fresh.status) }
      actor = b
      await run({ op: 'join', token: fresh.token, friend: true })
      expect(await run({ op: 'list' })).toMatchObject({ contacts: [{ labels: [] }] })
      actor = a
      expect(await run(write)).toEqual(unavailable)
      expect(await run({ op: 'list' })).toMatchObject({ contacts: [{ labels: [] }] })
    } finally {
      await db.user.deleteMany({ where: { id: { in: ids } } })
      actor = ''
    }
  })

  it('публикации обеих сторон не возвращаются после отзыва анкеты и повторного обмена профилями', async () => {
    const { roomAction: run } = await import('./room.action')
    const { prisma: db } = await import('@/lib/db')
    const ids: string[] = []
    try {
      for (const name of ['Аня', 'Саша']) {
        const user = await db.user.create({ data: { name, email: crypto.randomUUID() + '@example.test' } })
        ids.push(user.id)
      }
      const [a, b] = ids
      actor = a
      const invite = await run({ op: 'create', kind: 'work', workProfiles: true })
      if (invite.status !== 'created') { throw Error(invite.status) }
      actor = b
      const roomId = invite.id
      await run({ op: 'join', token: invite.token, workProfiles: true })
      const publish = async () => {
        for (const ownerId of ids) {
          const revision = await db.instructionRevision.create({
            data: { ownerId, locale: 'ru', audience: 'work', source: 'test', signature: 'test', decisions: '[]' },
          })
          await db.instructionPublication.create({
            data: { roomId, revisionId: revision.id, host: ownerId === a, lines: '[]' },
          })
        }
      }
      const count = () => db.instructionPublication.count({ where: { roomId } })
      const write = { op: 'write', id: roomId, host: false } as const
      await publish()
      expect(await run({ ...write, revision: 1, action: { type: 'withdraw' } })).toEqual({ status: 'saved' })
      expect(await count()).toBe(0)
      await publish()
      const disable = { type: 'workProfiles', enabled: false } as const
      expect(await run({ ...write, revision: 1, action: disable })).toEqual({ status: 'changed' })
      expect(await count()).toBe(2)
      expect(await run({ ...write, revision: 2, action: disable })).toEqual({ status: 'saved' })
      expect(await count()).toBe(0)
      const enable = { type: 'workProfiles', enabled: true } as const
      expect(await run({ ...write, revision: 3, action: enable })).toEqual({ status: 'saved' })
      actor = a
      expect(await run({ ...write, host: true, revision: 4, action: enable })).toEqual({ status: 'saved' })
      expect(await run({ op: 'open', id: roomId })).toMatchObject({ report: { workProfiles: 'live' } })
      expect(await count()).toBe(0)
    } finally {
      await db.user.deleteMany({ where: { id: { in: ids } } })
      actor = ''
    }
  })

  it('встречные ссылки дают один контакт, после истечения срока его нельзя открыть по старому ключу', async () => {
    const { roomAction: run } = await import('./room.action')
    const { prisma: db } = await import('@/lib/db')
    const ids: string[] = []
    try {
      for (const name of ['Аня', 'Дима']) {
        const user = await db.user.create({ data: { name, email: crypto.randomUUID() + '@example.test' } })
        ids.push(user.id)
      }
      const [a, b] = ids
      actor = a
      const fromA = await run({ op: 'invite', access: 'temporary' })
      actor = b
      const fromB = await run({ op: 'invite', access: 'temporary' })
      if (fromA.status !== 'created' || fromB.status !== 'created') { throw Error('Не созданы приглашения') }
      const receivedByB = run({ op: 'join', token: fromA.token, friend: true, temporary: true, viewer: b })
      actor = a
      const receivedByA = run({ op: 'join', token: fromB.token, friend: true, temporary: true, viewer: a })
      const [left, right] = await Promise.all([receivedByB, receivedByA])
      if (left.status !== 'joined') { throw Error(left.status) }
      expect(right).toEqual(left)
      expect(await db.togetherRoom.count({ where: { hostId: { in: ids } } })).toBe(1)
      await db.togetherRoom.update({ where: { id: left.id }, data: { expiresAt: new Date(0) } })
      expect(await run({ op: 'open', id: left.id, viewer: a, knownRevision: 1 })).toEqual({ status: 'unavailable' })
      const next = await run({ op: 'invite', access: 'ongoing' })
      if (next.status !== 'created') { throw Error(next.status) }
      actor = b
      expect(await run({ op: 'join', token: next.token, friend: true })).toEqual({ status: 'joined', id: next.id })
      expect(await run({ op: 'removeContact', id: left.id })).toEqual({ status: 'unavailable' })
      expect(await run({ op: 'open', id: next.id })).toMatchObject({ status: 'room', report: { friend: 'live' } })
      await db.user.delete({ where: { id: a } })
      expect(await run({ op: 'open', id: next.id })).toEqual({ status: 'unavailable' })
    } finally {
      await db.user.deleteMany({ where: { id: { in: ids } } })
      actor = ''
    }
  })

  it('срок выбирает отправитель, повторный вход не расширяет доступ, удаление закрывает всю пару', async () => {
    const { roomAction: run } = await import('./room.action')
    const { prisma: db } = await import('@/lib/db')
    const ids: string[] = []
    try {
      for (const name of ['Лена', 'Олег', 'Юля']) {
        const { id } = await db.user.create({ data: { name, email: crypto.randomUUID() + '@example.test' } })
        ids.push(id)
      }
      const [a, b, c] = ids
      actor = a
      expect(await run({ op: 'invite', access: 'ongoing', viewer: b })).toEqual({ status: 'changedAccount' })
      const invite = await run({ op: 'invite', access: 'temporary', viewer: a })
      if (invite.status !== 'created') { throw Error(invite.status) }
      const { id, token } = invite
      const pending = await db.togetherRoom.findUniqueOrThrow({ where: { id } })
      expect(pending.expiresAt.getTime() - Date.now()).toBeCloseTo(30 * 86400000, -4)
      actor = b
      expect(await run({ op: 'list', token })).toMatchObject({
        invitation: { name: 'Лена', friend: true, temporary: true },
      })
      const join = { op: 'join', token, friend: true, temporary: true } as const
      expect(await run({ op: 'join', token, friend: true })).toEqual({ status: 'unavailable' })
      expect(await run(join)).toEqual({ status: 'joined', id })
      expect(await run({ op: 'open', id })).toMatchObject({
        name: 'Лена',
        report: { temporary: true, friend: 'live' },
        expires: pending.expiresAt.getTime(),
      })
      const again = await run({ op: 'invite', access: 'ongoing' })
      if (again.status !== 'created') { throw Error(again.status) }
      actor = a
      expect(await run({ op: 'close', pending: true, id })).toEqual({ status: 'refresh' })
      expect(await run({ op: 'join', token: again.token, friend: true })).toEqual({ status: 'joined', id })
      expect(await run({ op: 'open', id })).toMatchObject({ expires: pending.expiresAt.getTime() })
      const old = await run({ op: 'create', kind: 'work' })
      if (old.status !== 'created') { throw Error(old.status) }
      actor = b
      await run({ op: 'join', token: old.token })
      const list = await run({ op: 'list' })
      if (list.status !== 'list') { throw Error(list.status) }
      expect(list.contacts).toHaveLength(1)
      expect(list.contacts[0]).toMatchObject({ name: 'Лена', primaryId: id, contactKey: expect.any(String) })
      expect(list.contacts[0].roles).toHaveLength(2)
      expect(await run({ op: 'open', id: old.id })).toMatchObject({ contactKey: list.contacts[0].contactKey })
      actor = c
      expect(await run({ op: 'join', token: again.token, friend: true })).toEqual({ status: 'unavailable' })
      expect(await run({ op: 'removeContact', id })).toEqual({ status: 'unavailable' })
      const unrelated = await run({ op: 'invite', access: 'ongoing' })
      if (unrelated.status !== 'created') { throw Error(unrelated.status) }
      actor = a
      await run({ op: 'join', token: unrelated.token, friend: true })
      expect(await run({ op: 'removeContact', id: old.id, viewer: b })).toEqual({ status: 'changedAccount' })
      expect(await run({ op: 'removeContact', id: old.id })).toEqual({ status: 'closed' })
      expect(await run({ op: 'open', id: unrelated.id })).toMatchObject({ name: 'Юля', status: 'room' })
      actor = b
      expect(await run({ op: 'open', id })).toEqual({ status: 'unavailable' })
      expect(await run({ op: 'open', id: old.id })).toEqual({ status: 'unavailable' })
    } finally {
      await db.user.deleteMany({ where: { id: { in: ids } } })
      actor = ''
    }
  })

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
      actor = stranger
      await run({ op: 'list', viewer: stranger })
      expect(await db.togetherRoom.findUnique({ where: { id } })).toBeNull()
      actor = host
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
      expect((await run({ ...open, knownRevision: 1, viewer: host })).status).toBe('changedAccount')
      const duplicate = await run({ op: 'create', kind: 'friends', friend: true })
      if (duplicate.status !== 'created') { throw Error(duplicate.status) }
      actor = host
      expect(await run({ op: 'join', token: duplicate.token, friend: true })).toEqual({
        status: 'joined',
        id: friend.id,
      })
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
