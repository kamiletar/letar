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
