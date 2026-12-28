import { expect, test } from 'bun:test'
import { openHistory } from './history'
import { createPosition } from './position'

function setup(history = openHistory('Movies'), id = '01') {
  const snapshots: string[] = []
  const seeks: number[] = []
  const controller = createPosition({
    history,
    id,
    persist: async () => {
      snapshots.push(history.serialize())
      return true
    },
    display: () => {},
    onFailure: () => {
      throw Error('Ошибка записи')
    },
  })
  const send = (target: number) => seeks.push(target)
  const player = {
    ...controller,
    seek: (time: number) => controller.seek(time, send),
    load: (duration: number, restart = false) => controller.load(duration, restart, send),
  }
  return { player, history, snapshots, seeks }
}

test('Пауза и фон сохраняют последнее время между периодическими записями', () => {
  const { player, history, snapshots } = setup()
  player.progress(3)
  expect(player.load(0)).toBe(false)
  expect(snapshots).toHaveLength(0)
  expect(player.load(100)).toBe(true)
  player.progress(10)
  player.progress(11)
  expect(snapshots).toHaveLength(1)
  player.flush()
  expect(history.resume('01')).toBe(11)
  player.interrupt(12)
  expect(history.resume('01')).toBe(12)
})

test('Холодный старт восстанавливает позицию один раз, даже при смене звука', () => {
  const { player, snapshots } = setup()
  player.load(100)
  player.progress(33)
  player.leave()
  const cold = setup(openHistory('Movies', snapshots.at(-1)))
  cold.player.load(100)
  cold.player.progress(0)
  cold.player.flush()
  expect(cold.history.resume('01')).toBe(33)
  cold.player.confirm({ seekTime: 33, currentTime: 33 })
  expect(cold.player.load(100)).toBe(false)
  expect(cold.seeks).toEqual([33])
  const restart = setup(cold.history)
  restart.player.load(100, true)
  expect(restart.seeks).toEqual([])
})

test('Выход до подтверждения двух перемоток сохраняет последнюю цель', () => {
  const { history, player } = setup()
  player.load(100)
  player.seek(80)
  player.seek(25)
  player.confirm({ seekTime: 80, currentTime: 80 })
  player.progress(81)
  player.leave()
  const next = setup(history, '02')
  next.player.load(100)
  next.player.progress(9)
  player.confirm({ seekTime: 25, currentTime: 24 })
  player.progress(82)
  player.flush()
  expect(history.resume('01')).toBe(25)
  expect(history.resume('02')).toBe(9)
})

test('После подтверждения сохраняется фактическое время, конец не возобновляется', () => {
  const { history, player } = setup()
  player.load(100)
  player.seek(40.2)
  player.confirm({ seekTime: Math.fround(40.2), currentTime: 40.19 })
  expect(history.resume('01')).toBe(40.19)
  player.finish()
  player.progress(41)
  player.leave()
  expect(history.resume('01')).toBe(0)
})
