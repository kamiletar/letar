import { expect, test } from 'bun:test'
import { folderAction, type FolderPort } from './folder'

const port: FolderPort = {
  restore: async () => 'Сезон',
  choose: async () => null,
  forget: async () => null,
}
test('отмена сохраняет предыдущую папку, забывание очищает', async () => {
  const saved = await folderAction(port, 'restore', null)
  expect(saved.name).toBe('Сезон')
  expect((await folderAction(port, 'choose', saved.name)).name).toBe('Сезон')
  expect((await folderAction(port, 'forget', saved.name)).name).toBeNull()
})
test('недоступная карта и отзыв доступа требуют повторного выбора', async () => {
  for (const code of ['denied', 'missing']) {
    const broken = {
      ...port,
      restore: async () => {
        throw { code }
      },
    }
    const state = await folderAction(broken, 'restore', 'Сезон')
    expect(state.name).toBeNull()
    expect(state.error).toBeTruthy()
  }
})
