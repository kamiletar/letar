import { expect, mock, test } from 'bun:test'
import { indexSeason } from './season'
mock.module(
  'react-native',
  () => ({
    FlatList: 'FlatList',
    Text: 'Text',
    View: 'View',
    Pressable: 'Pressable',
    StyleSheet: { create: (s: unknown) => s },
  }),
)
const { SeriesList, Catalog, EpisodeRow, ScanFeedback } = await import('./Catalog')
test('прогресс, отмена, ошибка и повтор', () => {
  let clicked = 0
  const action = () => {
    clicked++
  }
  for (const state of [{ status: 'reading', count: 12 }, { status: 'error' }, { status: 'cancelled' }] as const) {
    const node = ScanFeedback({ state, onRetry: action, onCancel: action })
    expect(JSON.stringify(node)).toContain(state.status === 'reading' ? '12' : 'Обновить')
    node.props.children[1].props.onPress()
  }
  expect(clicked).toBe(3)
})
test('пустой список, длинные имена и выбор второй из 24 серий', () => {
  const prefix = 'Длинное название '.repeat(8)
  const files = Array.from({ length: 24 }, (_, i) => prefix + 'S01E' + String(i + 1).padStart(2, '0'))
  const render = (paths: string[]) =>
    Catalog({
      index: indexSeason(paths.map((relativePath, i) => ({ id: String(i), relativePath }))),
      selected: '1',
      onWatch: (id) => {
        selected = 'play' + id
      },
      onSelect: (id) => {
        selected = id
      },
      header: null,
    })
  let selected = ''
  expect(JSON.stringify(render([]).props.ListEmptyComponent)).toContain('Серии не найдены')
  const list = render([...files.map((f) => f + '.mkv'), files[1] + '.IVI.mka', 'OP01.mkv'])
  expect(list.props.data).toHaveLength(25)
  const element = list.props.renderItem({ item: list.props.data[1] })
  const plain = EpisodeRow(list.props.renderItem({ item: list.props.data[0] }).props)
  expect(JSON.stringify(plain)).toContain('Встроенные дорожки')
  expect(JSON.stringify(plain)).not.toContain('Субтитры: 0')
  const row = EpisodeRow(element.props)
  expect(JSON.stringify(row)).toContain('Внешние')
  row.props.children[0].props.onPress()
  expect(selected).toBe('1')
  row.props.children[1].props.onPress()
  expect(selected).toBe('play1')
  expect(row.props.children[0].props.accessibilityLabel).toContain(files[1])
  expect(JSON.stringify(row)).toContain('IVI')
  expect(JSON.stringify(list.props.renderItem({ item: list.props.data[24] }))).toContain('Бонусы')
})

test('Вход по полному пути различает одноимённые сезоны', () => {
  let selected = ''
  const collections = ['A/S01', 'B/S01'].map((path) => ({
    path,
    index: { ...indexSeason([]), manual: { get: () => [] } },
  }))
  const list = SeriesList({
    collections,
    header: null as never,
    choose: (path) => {
      selected = path
    },
  })
  list.props.renderItem({ item: collections[1] }).props.onPress()
  expect(selected).toBe('B/S01')
})
