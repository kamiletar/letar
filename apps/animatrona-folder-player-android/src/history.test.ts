import { expect, test } from 'bun:test'
import { openHistory } from './history'
const track = { id: 'a', videoId: 'v', kind: 'audio' as const, language: 'ru', groupName: 'IVI', episodeNumber: 1 }
test('Две папки хранят одноимённые серии независимо и более свежая запись побеждает', () => {
  const a = openHistory('one'), b = openHistory('two')
  a.save('v', 50, 100, 100)
  b.save('v', 70, 100, 110)
  a.save('v', 20, 100, 90)
  expect(a.resume('v', 110)).toBe(50)
  expect(b.resume('v', 110)).toBe(70)
  expect(a.resume('v', 100 + 31 * 86400000)).toBe(0)
  a.save('v', 96, 100, 120)
  expect(a.resume('v', 130)).toBe(0)
})
test('Старое состояние, частичная запись и очистка', () => {
  const a = openHistory(
    'one',
    JSON.stringify({ version: 1, positions: { v: { time: 45, duration: 60, updatedAt: 100 }, bad: { time: 4 } } }),
    110,
  )
  expect(a.resume('v', 110)).toBe(45)
  expect(a.resume('bad', 110)).toBe(0)
  expect(openHistory('one', '{').resume('v')).toBe(0)
  expect(openHistory('two', a.serialize(), 110).resume('v', 110)).toBe(0)
  expect(openHistory('one').resume('v')).toBe(0)
})
test('Озвучка переносится на другую серию, ручной выбор привязан к одной', () => {
  const a = openHistory('one')
  a.choose('v', 'a', [track])
  a.choose('other', 'manual', [])
  const b = openHistory('one', a.serialize())
  expect(b.voice('v2', [{ ...track, id: 'b', videoId: 'v2' }], [])).toBe('b')
  expect(b.voice('other', [], ['manual'])).toBe('manual')
  expect(b.voice('other', [], [])).toBeUndefined()
  b.choose('v', undefined, [track], 'ja')
  expect(b.voice('v', [track], [])).toBeUndefined()
  expect(openHistory('one', b.serialize()).embedded('v')).toBe('ja')
})

test('Потеря доступа и очистка истории исключают позднее сохранение', async () => {
  const { library } = await import('./library')
  let token = 1, raw = '', allowed = true, sequence = 0
  const port = {
    restore: async () => {
      if (!allowed) { throw { code: 'denied' } }
      return 'Сезон'
    },
    choose: async () => null,
    forget: async () => null,
    openRecent: async () => 'Другой сезон',
    history: async () => ({ token: ++token, tree: allowed ? 'tree' : null, raw, recent: [] }),
    clearHistory: async () => {
      allowed = false
      raw = ''
      return null
    },
    saveHistory: async (t: number, n: number, s: string) => {
      if (t !== token || sequence >= n) { return false }
      sequence = n
      raw = s
      return true
    },
  }
  const old = await library(port, 'restore', null)
  old.history?.save('v', 40, 100)
  expect(await old.persist()).toBe(true)
  const cleared = await library(port, 'clear', 'Сезон')
  expect(cleared.history).toBeNull()
  expect(await old.persist()).toBe(false)
  expect(raw).toBe('')

  expect((await library(port, 'restore', null)).folder.error).toContain('Нет доступа')
})

test('Одинаковые номера в Movies не делят выбор озвучки', () => {
  const h = openHistory('Movies')
  h.choose('v', undefined, [track], undefined, 'A')
  const restored = openHistory('Movies', h.serialize())
  expect(restored.voice('v', [track], [], 'A')).toBeUndefined()
  expect(restored.voice('w', [{ ...track, videoId: 'w', id: 'b' }], [], 'B')).toBe('b')
})

test('Сброс ручной привязки возвращает выбор папки', () => {
  const state = openHistory('Movies')
  state.choose('v', 'a', [track])
  state.choose('v', 'manual', [track])
  expect(state.voice('v', [track], ['manual'])).toBe('manual')
  state.resetManual('v')
  expect(state.voice('v', [track], ['manual'])).toBe('a')
})

test('Плавность ASS сохраняется для дерева, сбрасывается и проверяется при чтении', () => {
  const h = openHistory('movies')
  expect(h.assFps).toBe(0)
  for (const fps of [15, 30, 60, 0] as const) {
    h.setAssFps(fps)
    expect(openHistory('movies', h.serialize()).assFps).toBe(fps)
    expect(openHistory('other', h.serialize()).assFps).toBe(0)
  }
  expect(openHistory('movies', JSON.stringify({ version: 2, tree: 'movies', assFps: 99 })).assFps).toBe(0)
})

test('Старый выбор RU при внешнем звуке совпадает с исходной дорожкой MKV', () => {
  const raw = JSON.stringify({
    version: 2,
    tree: 't',
    internalText: { v: '0:3|ru|Russian|0', other: '4|ru|Russian|0' },
  })
  const history = openHistory('t', raw)
  expect(history.internalSubtitle('v')).toBe('3|ru|Russian|0')
  history.choose('v', undefined, [], 'embedded')
  expect(openHistory('t', history.serialize()).internalSubtitle('v')).toBe('3|ru|Russian|0')
  expect(history.internalSubtitle('other')).toBe('4|ru|Russian|0')
})

test('Встроенные субтитры не подменяют внешний файл или звуковую дорожку', () => {
  const h = openHistory('tree')
  h.choose('v', undefined, [], 'audio')
  h.chooseSubtitle('v', undefined, [], 'season', 'ru-2')
  const restored = openHistory('tree', h.serialize())
  expect(restored.internalSubtitle('v')).toBe('ru-2')
  expect(restored.internalSubtitle('other')).toBeUndefined()
  expect(restored.embedded('v')).toBe('audio')
  restored.chooseSubtitle('v', undefined, [], 'season')
  expect(restored.internalSubtitle('v')).toBeUndefined()
})
