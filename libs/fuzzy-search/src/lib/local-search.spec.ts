import { expect, it } from 'vitest'
import { createTextSearch, searchText } from '../index'

const data = ['Чайная роза', 'Розалия', 'Роза Мондиаль · Белая · 60 см', 'Роза', 'Гвоздика', 'Зелёная лента']
const find = createTextSearch(data, (x) => x)
it('пунктуация английской клавиатуры может быть русской буквой', () => {
  const search = createTextSearch(['Тюльпан белый', 'Букет', 'Роза'], (x) => x)
  expect(search('n.kmgfy белый')).toEqual(['Тюльпан белый'])
  expect(search(',ertn')).toEqual(['Букет'])
  expect(search('роза,')).toEqual(['Роза'])
})
it('сначала точное название, затем слово и префикс, равные сохраняют порядок', () => {
  expect(find(' РОЗА ')).toEqual([data[3], data[0], data[2], data[1]])
  expect(find('  ')).toEqual(data)
  expect(find('!!!')).toEqual([])
})
it.each([
  'мондиаль роза',
  'рзоа белая',
  'розаа 60',
  'hjpf мондиаль',
  'Мондиалб роз',
  'белая, 60см',
  'мондиль роза',
  'Мондилб',
])('%s', (query) => {
  expect(find(query)).toEqual([data[2]])
})
it('раскладка, ё, обратное направление, приоритет исходного написания', () => {
  expect(find('зеленая')).toEqual([data[5]])
  expect(find('hjpf')[0]).toBe('Роза')
  expect(searchText(['rose', 'кщыу'], 'кщыу', (x) => x)).toEqual(['кщыу', 'rose'])
})
it('без опечаток в числах и коротких словах, все слова обязательны', () => {
  expect(find('61')).toEqual([])
  expect(find('роз синий')).toEqual([])
  expect(find('рзо')).toEqual([])
  expect(find('роз')).toContain('Роза')
  expect(find('x'.repeat(500))).toEqual([])
})
it('индекс использует исходные объекты и не перечитывает их при наборе', () => {
  let count = 0
  const rows = [{ title: 'Большая коробка' }]
  const search = createTextSearch(rows, (row) => {
    count++
    return row.title
  })
  expect(search('корбока')[0]).toBe(rows[0])
  expect(search('больш')[0]).toBe(rows[0])
  expect(count).toBe(1)
})
