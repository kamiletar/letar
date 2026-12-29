import { expect, it } from 'vitest'
import { type Replica, synchronize } from './queue'

it('При потере ответа сохраняет голову, после повтора отправляет хвост по порядку', async () => {
  let current: Replica<number, string> = { snapshot: 0, pending: ['a', 'b'], seen: 0 }
  const received = new Set<string>()
  const sync = () =>
    synchronize(async () => current, async (v) => {
      current = v
    }, async (op) => {
      if (op) { received.add(op) }
      if (!current.seen && received.size === 1 && !failed) {
        failed = true
        throw Error('offline')
      }
      return { snapshot: received.size }
    })
  let failed = false
  await expect(sync()).rejects.toThrow('offline')
  expect(current.pending).toEqual(['a', 'b'])
  await sync()
  expect([...received]).toEqual(['a', 'b'])
  expect(current.pending).toEqual([])
  expect(current.snapshot).toBe(2)
})
it('Не удаляет спорный документ и последующие', async () => {
  const current = { snapshot: 1, pending: ['x', 'y'], seen: 0 }
  await expect(synchronize(async () => current, async () => {
    throw Error('лишняя запись')
  }, async () => ({ error: 'STALE' }))).resolves.toBe('STALE')
})
