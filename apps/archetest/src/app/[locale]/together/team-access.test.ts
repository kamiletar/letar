// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'

let actor = ''
vi.mock('@/lib/auth', () => ({ getSession: async () => actor ? { user: { id: actor } } : null }))

describe.skipIf(process.env.ARCHETEST_CONTACTS_DB_TEST !== '1')('AT-217/221/232 · доступ к команде', () => {
  it('проверяет доступ к одному или двум составам до и после расчёта', {
    timeout: 40000,
  }, async () => {
    const { readTeam, roomAction } = await import('./room.action')
    const { prisma: db } = await import('@/lib/db')
    const scoring = await import('../_lib/server-scoring')
    const ids: string[] = []
    const no = { status: 'unavailable' }
    try {
      for (const name of ['Кира', 'Ваня', 'Лиза', 'Антон', 'Лев', 'Ира', 'Юля', 'Аня', 'Саша', 'Игорь']) {
        const user = await db.user.create({ data: { name, email: crypto.randomUUID() + '@example.test' } })
        ids.push(user.id)
      }
      const [a, b, c, d] = ids
      async function connect(host: string, guest: string, mode: 'work' | 'legacy' | 'friend' = 'friend') {
        actor = host
        const link = await roomAction(
          mode === 'friend'
            ? { op: 'invite', access: 'ongoing' }
            : { op: 'create', kind: 'work', workProfiles: mode === 'work' ? true : undefined },
        )
        if (link.status !== 'created') { throw Error(link.status) }
        actor = guest
        const result = await roomAction({
          op: 'join',
          token: link.token,
          ...(mode === 'friend' ? { friend: true as const } : mode === 'work' ? { workProfiles: true as const } : {}),
        })
        expect(result.status).toBe('joined')
        return link.id
      }
      const ab = await connect(a, b)
      const ba = await connect(b, a, 'work')
      const ca = await connect(c, a, 'work')
      const bd = await connect(b, d)
      const ad = await connect(a, d, 'legacy')
      actor = a
      const pending = await roomAction({ op: 'invite', access: 'temporary' })
      if (pending.status !== 'created') { throw Error(pending.status) }
      const more: string[] = []
      for (const peer of ids.slice(4)) { more.push(await connect(peer, a)) }
      const all = [ca, ...more.slice(0, 5), ab]
      const input = { viewer: a, ids: [ab, ca] }
      actor = ''
      expect(await readTeam(input)).toEqual({ status: 'login' })
      actor = b
      expect(await readTeam(input)).toEqual({ status: 'changedAccount' })
      actor = a
      const read = vi.spyOn(scoring, 'readCumulativeProfile')
      for (
        const wrong of [
          [ab],
          [ab, ca, bd],
          [ab, ab],
          [ab, ba],
          [ab, bd],
          [ab, ad],
          [ab, pending.id],
          [ab, ca, ...more],
          [ca, ab, ba],
          [ca, ab, ca],
          [ab, ca, pending.id],
        ]
      ) {
        expect(await readTeam({ ...input, ids: wrong })).toEqual(no)
      }
      expect(read).not.toHaveBeenCalled()
      const result = await readTeam(input)
      expect(result).toEqual({
        status: 'team',
        self: [],
        contacts: [{ id: ab, scores: [] }, { id: ca, scores: [] }],
        expires: expect.any(Number),
      })
      expect(read).toHaveBeenCalledTimes(3)
      // Повреждённый обмен с незавершённой стороной не может открыть данные через команду.
      const active = await db.togetherRoom.findUniqueOrThrow({ where: { id: ab }, select: { state: true } })
      const incomplete = JSON.parse(active.state)
      incomplete.b.ready = false
      await db.togetherRoom.update({ where: { id: ab }, data: { state: JSON.stringify(incomplete) } })
      expect(await readTeam(input)).toEqual(no)
      expect(read).toHaveBeenCalledTimes(3)
      await db.togetherRoom.update({ where: { id: ab }, data: { state: active.state } })
      const full = await readTeam({ viewer: a, ids: all })
      expect(full.status === 'team' && full.contacts.map(({ id }) => id)).toEqual(all)
      expect(read).toHaveBeenCalledTimes(11)

      const alternativeOnly = more[5]
      const comparison = { viewer: a, ids: all, alternative: [alternativeOnly, ca] }
      const earliest = new Date(Date.now() + 86400000)
      await db.togetherRoom.update({ where: { id: alternativeOnly }, data: { expiresAt: earliest } })
      const selfLink = await db.togetherRoom.create({
        data: { hostId: a, guestId: a, expiresAt: earliest, state: active.state },
        select: { id: true },
      })
      read.mockClear()
      expect(await readTeam({ ...comparison, ids: [ab] })).toEqual(no)
      for (
        const alternative of [
          [],
          [ca],
          [...all, alternativeOnly],
          [ca, ca],
          [ca, ba],
          [ca, bd],
          [ca, ad],
          [ca, pending.id],
          [ca, selfLink.id],
          [ca, crypto.randomUUID()],
        ]
      ) {
        expect(await readTeam({ ...comparison, alternative })).toEqual(no)
      }
      expect(read).not.toHaveBeenCalled()
      expect(await readTeam(comparison)).toEqual({
        status: 'team',
        self: [],
        contacts: [...all, alternativeOnly].map((id) => ({ id, scores: [] })),
        expires: earliest.getTime(),
      })
      expect(read.mock.calls.map(([, userId]) => userId)).toEqual([a, c, ...ids.slice(4, 9), b, ids[9]])
      read.mockImplementationOnce(async () => {
        await db.togetherRoom.update({ where: { id: alternativeOnly }, data: { revision: { increment: 1 } } })
        return { scores: null, totalAnswered: 0 }
      })
      expect(await readTeam(comparison)).toEqual(no)
      read.mockImplementationOnce(async () => {
        await db.togetherRoom.delete({ where: { id: alternativeOnly } })
        return { scores: null, totalAnswered: 0 }
      })
      expect(await readTeam(comparison)).toEqual(no)
      read.mockClear()
      expect(await readTeam(comparison)).toEqual(no)
      expect(read).not.toHaveBeenCalled()

      read.mockImplementationOnce(async () => {
        await db.togetherRoom.update({ where: { id: more[4] }, data: { revision: { increment: 1 } } })
        return { scores: null, totalAnswered: 0 }
      })
      expect(await readTeam({ viewer: a, ids: all })).toEqual(no)
      read.mockImplementationOnce(async () => {
        await db.togetherRoom.delete({ where: { id: ca } })
        return { scores: null, totalAnswered: 0 }
      })
      expect(await readTeam(input)).toEqual(no)
      expect(await readTeam(input)).toEqual(no)
      const da = await connect(d, a, 'work')
      actor = a
      await db.togetherRoom.update({ where: { id: da }, data: { expiresAt: new Date(0) } })
      expect(await readTeam({ ...input, ids: [ab, da] })).toEqual(no)
    } finally {
      vi.restoreAllMocks()
      await db.user.deleteMany({ where: { id: { in: ids } } })
      actor = ''
    }
  })
})
