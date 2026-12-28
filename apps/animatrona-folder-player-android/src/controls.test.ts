import { expect, mock, test } from 'bun:test'
mock.module(
  'react-native',
  () => ({
    FlatList: 'FlatList',
    Text: 'Text',
    View: 'View',
    Pressable: 'Pressable',
    Modal: 'Modal',
    StyleSheet: { create: (x: unknown) => x },
  }),
)
const { TrackMenu, seekSeconds } = await import('../../../libs/exoplayer-sync/src/controls')
test('Позиция ограничена шириной шкалы в обеих ориентациях', () => {
  expect(seekSeconds(0, 0, 500)).toBe(0)
  expect(seekSeconds(-10, 300, 120)).toBe(0)
  expect(seekSeconds(450, 900, 120)).toBe(60)
  expect(seekSeconds(340, 300, 120)).toBe(120)
})
test('Локальные и сетевые дорожки передают исходный ключ, отмена сохраняет выбор', () => {
  for (const id of ['content://tree/123', 'track-123']) {
    let selection = '', closed = 0
    const item = { id, label: 'Длинное имя '.repeat(60) }
    const menu = TrackMenu({
      title: 'Озвучки',
      options: [item],
      onCancel: () => {
        closed++
      },
      onSelect: (key) => {
        selection = key
      },
      selected: null,
    })
    menu.props.onRequestClose()
    expect(closed).toBe(1)
    expect(selection).toBe('')
    const row = menu.props.children.props.children.props.children[1].props.renderItem({ item })
    expect(row.props.accessibilityLabel).toBe(item.label)
    row.props.onPress()
    expect(selection).toBe(id)
  }
})
