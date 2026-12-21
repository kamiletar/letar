// @vitest-environment node
import { expect, it, vi } from 'vitest'
import type { InstructionRequest } from '../_lib/instruction-store'
import { instructionAction } from './instruction.action'

const { transact, session } = vi.hoisted(() => ({ transact: vi.fn(), session: vi.fn() }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: session } } }))
vi.mock('@/lib/db', () => ({ prisma: { $transaction: transact } }))

const save = {
  op: 'save',
  locale: 'ru',
  source: 'session',
  audience: 'work',
  viewer: 'author',
  expectedId: null,
  decisions: { reply: { status: 'edited', text: 'Пример' } },
  signature: '4.1.abcdef12',
} as const

it('отбрасывает недопустимые поля и значения до БД', async () => {
  session.mockResolvedValue({ user: { id: save.viewer } })
  for (
    const fields of [
      { viewer: undefined },
      { ownerId: 'someone' },
      { expectedId: undefined },
      { signature: 'текст' },
      { locale: 'fr' },
      { source: 'url' },
      { audience: 'all' },
      { decisions: { unknown: { status: 'dismissed' } } },
      { decisions: { help: { status: 'dismissed', text: 'нет' } } },
      { decisions: { reply: { status: 'edited', text: ' ' } } },
      { decisions: { help: { status: 'confirmed', text: 'x'.repeat(601) } } },
      { decisions: { help: { status: 'edited', text: 'да', basis: 'баллы' } } },
    ]
  ) {
    expect(await instructionAction({ ...save, ...fields } as InstructionRequest)).toMatchObject({
      status: 'unavailable',
    })
  }
  expect(transact).not.toHaveBeenCalled()
})

it('повторно проверяет сессию и не раскрывает запрос при сбое БД', async () => {
  session.mockResolvedValueOnce({ user: { id: save.viewer } }).mockResolvedValueOnce(null)
  transact.mockRejectedValueOnce(new Error(JSON.stringify(save)))
  expect(await instructionAction(save)).toEqual({ success: false, error: 'unavailable', status: 'unavailable' })
  expect(await instructionAction(save)).toMatchObject({ status: 'login' })
  expect(transact).toHaveBeenCalledTimes(1)
  expect(session).toHaveBeenLastCalledWith(expect.objectContaining({ query: { disableCookieCache: true } }))
})

const guideSave = {
  op: 'guideSave',
  viewer: 'author',
  locale: 'ru',
  source: 'session',
  audience: 'close',
  expectedId: null,
  data: {
    changes: { text: { quiet: 'Мои слова' }, hidden: [] },
    snapshot: [{ topic: 'quiet', lines: ['Тишина', 'Мои слова'] }],
  },
} satisfies InstructionRequest

it('не принимает личную тему, исключённый абзац или внутренние поля главы в снимке адресата', async () => {
  session.mockResolvedValue({ user: { id: 'author' } })
  for (
    const data of [
      { ...guideSave.data, snapshot: [{ topic: 'period', lines: ['Личное'] }] },
      { ...guideSave.data, snapshot: [{ topic: 'quiet', lines: ['Текст'], basis: [{ score: 77 }] }] },
      { ...guideSave.data, changes: { text: {}, hidden: ['quiet'] } },
      { ...guideSave.data, changes: { text: { relationship: 'Личное' }, hidden: [] } },
    ]
  ) {
    expect(await instructionAction({ ...guideSave, data } as InstructionRequest)).toMatchObject({
      status: 'unavailable',
    })
  }
  expect(transact).not.toHaveBeenCalled()
  expect(await instructionAction({ ...guideSave, viewer: 'other' })).toMatchObject({ status: 'changedAccount' })
})

it('сохраняет новую редакцию отдельно от прежних шести строк и проверяет последнюю версию', async () => {
  session.mockResolvedValue({ user: { id: 'author' } })
  const findFirst = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'newest' })
  const create = vi.fn(async ({ data }) => ({ id: 'newest', ...data }))
  transact.mockImplementation((callback) =>
    callback({ $queryRaw: vi.fn(), instructionRevision: { findFirst, create } })
  )
  expect(await instructionAction(guideSave)).toMatchObject({
    status: 'guideSaved',
    version: { id: 'newest', ...guideSave.data },
  })
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      data: expect.objectContaining({ source: 'guide-session', audience: 'close', ownerId: 'author' }),
    }),
  )
  expect(await instructionAction(guideSave)).toMatchObject({ status: 'conflict' })
})

it('держит личную версию закрытой и выдаёт по разрешённой версии только строки просмотренного снимка', async () => {
  session.mockResolvedValue({ user: { id: 'author' } })
  const room = {
    id: 'room',
    hostId: 'author',
    guestId: 'peer',
    revision: 3,
    expiresAt: new Date(Date.now() + 60000),
    state: JSON.stringify({ friend: 'live' }),
  }
  const findFirst = vi.fn().mockResolvedValueOnce({ locale: 'ru', audience: 'self', source: 'guide-session' })
    .mockResolvedValueOnce({ locale: 'ru', audience: 'close', source: 'guide-session' })
    .mockResolvedValueOnce({
      id: 'newest',
      decisions: JSON.stringify({
        ...guideSave.data,
        changes: { text: { boundaries: 'Приватное' }, hidden: ['boundaries'] },
      }),
    })
  const create = vi.fn().mockResolvedValue({ id: 'snapshot' })
  const db = {
    $queryRaw: vi.fn().mockResolvedValue([{ id: 'room' }]),
    togetherRoom: {
      findUnique: vi.fn().mockResolvedValue(room),
      findMany: vi.fn().mockResolvedValue([room]),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    instructionRevision: { findFirst },
    instructionPublication: { findFirst: vi.fn().mockResolvedValue(null), create },
  }
  transact.mockImplementation((callback) => callback(db))
  const publish = {
    op: 'publish',
    viewer: 'author',
    revisionId: 'newest',
    roomId: 'room',
    version: 3,
    expectedId: null,
  } as const
  expect(await instructionAction(publish)).toMatchObject({ status: 'unavailable' })
  expect(create).not.toHaveBeenCalled()
  expect(await instructionAction(publish)).toEqual({
    status: 'published',
    outgoing: { id: 'snapshot', revisionId: 'newest', lines: ['Тишина', 'Мои слова'] },
  })
  expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { ownerId: 'author', id: 'newest' } }))
  expect(JSON.stringify(create.mock.calls)).not.toContain('Приватное')
})
