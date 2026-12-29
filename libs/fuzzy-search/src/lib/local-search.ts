import { correctKeyboardLayout } from './keyboard-layout'

const normalize = (text: string) => text.normalize('NFC').toLowerCase().replaceAll('ё', 'е')
const split = (text: string) => text.match(/\p{L}+|\p{N}+/gu) ?? []

/** Расстояние Дамерау — Левенштейна. Матрица только для коротких слов близкой длины. */
function distance(a: string, b: string) {
  const width = b.length + 2
  const infinity = a.length + b.length
  const d = new Uint16Array((a.length + 2) * width)
  const last = new Map<string, number>()
  for (let i = 0; i <= a.length; i++) {
    d[(i + 1) * width] = infinity
    d[(i + 1) * width + 1] = i
  }
  for (let j = 0; j <= b.length; j++) {
    d[j + 1] = infinity
    d[width + j + 1] = j
  }
  d[0] = infinity
  for (let i = 1; i <= a.length; i++) {
    let match = 0
    for (let j = 1; j <= b.length; j++) {
      const row = last.get(b.charAt(j - 1)) ?? 0
      const column = match
      const same = a.charAt(i - 1) === b.charAt(j - 1)
      if (same) { match = j }
      const pos = (i + 1) * width + j + 1
      d[pos] = Math.min(
        d[pos - width - 1]! + Number(!same),
        d[pos - 1]! + 1,
        d[pos - width]! + 1,
        d[row * width + column]! + (i - row) + (j - column) - 1,
      )
    }
    last.set(a.charAt(i - 1), i)
  }
  return d[d.length - 1]!
}

function penalty(term: string, words: string[]) {
  if (words.includes(term)) { return 0 }
  if (words.some((word) => word.startsWith(term))) { return 1 }
  if (words.some((word) => word.includes(term))) { return 2 }
  if (term.length < 4 || term.length > 48 || /^\p{N}/u.test(term)) { return Infinity }
  const max = term.length >= 7 ? 2 : 1
  let best = Infinity
  for (const word of words) {
    if (Math.abs(word.length - term.length) > max || /^\p{N}/u.test(word)) { continue }
    const diff = distance(term, word)
    if (diff <= max) { best = Math.min(best, 5 + diff) }
    if (diff === 1) { break }
  }
  return best
}

/** Индекс снимка. Повторно используйте его, пока не изменились строки или язык. */
export function createTextSearch<T>(items: readonly T[], text: (item: T) => string) {
  const index = items.map((item) => ({ item, words: split(normalize(text(item))) }))
  function run(query: string): T[] {
    const raw = split(query.toLowerCase().normalize('NFC'))
    if (!raw.length) { return [] }
    const terms = raw.map((token) => ({ term: normalize(token), alt: normalize(correctKeyboardLayout(token)) }))
    const hits: { item: T; score: number }[] = []
    for (const { item, words } of index) {
      let score = 0
      for (const { term, alt } of terms) {
        let cost = penalty(term, words)
        if (cost > 3 && alt !== term) { cost = Math.min(cost, 3 + penalty(alt, words)) }
        score += cost
        if (!Number.isFinite(score)) { break }
      }
      if (!Number.isFinite(score)) { continue }
      if (
        words.length === terms.length && terms.every(({ term, alt }, i) => term === words[i] || alt === words[i])
      ) { score -= 0.5 }
      hits.push({ item, score })
    }
    return hits.sort((a, b) => a.score - b.score).map((hit) => hit.item)
  }
  return (query: string): T[] => {
    if (!query.trim()) { return index.map((entry) => entry.item) }
    // В неверной раскладке б, ю, ж и другие буквы попадают на клавиши пунктуации.
    // До разбиения на слова проверяем и такой вариант, сохраняя буквальный запрос первым.
    const restored = query.replace(
      /[a-z[\];',.]+/gi,
      (chunk) => /[a-z]/i.test(chunk) && /[^a-z]/i.test(chunk) ? correctKeyboardLayout(chunk) : chunk,
    )
    if (restored === query) { return run(query) }
    return [...new Set([...run(query), ...run(restored)])]
  }
}

/** Все слова запроса обязательны. Равные результаты сохраняют исходный порядок. */
export function searchText<T>(items: readonly T[], query: string, text: (item: T) => string) {
  if (!query.trim()) { return [...items] }
  return createTextSearch(items, text)(query)
}
