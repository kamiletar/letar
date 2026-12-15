import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

type Person = { id: string; name: string; role: string; color: string }
type Poem = {
  id: string
  poetId: string
  label: string
  endMs: number
  onsetMs: number | null
  delayMs: number | null
  newScore: number
  oldScore: number
}
type Data = {
  event: { durationMs: number; poems: Poem[] }
  people: Person[]
  texts: Record<string, { title: string; stanzas: string[][]; notes: string[] }>
  cues: Record<string, { startMs: number | null; endMs: number }>
  reactions: Record<string, { activeMs: number; peak: number | null; truncated: boolean }>
  media: Record<string, { path: string }>
}
const [source, output] = process.argv.slice(2)
if (!source || !output) { throw new Error('Укажите каталог данных и каталог сборки') }
const d: Data = JSON.parse(await readFile(join(source, 'manifest.json'), 'utf8'))
if (d.event.poems.length !== 39 || d.people.filter((p) => p.role === 'poet').length !== 6) {
  throw new Error('Неверный состав записи')
}
const escape = (v: string) =>
  v.replace(/[&<>"']/g, (a) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[a]!))
const number = (v: number, digits = 1) =>
  v.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const time = (ms: number) => {
  const sec = Math.floor(ms / 1000)
  const tail = String(sec % 60).padStart(2, '0')
  const min = Math.floor(sec / 60)
  return min < 60 ? min + ':' + tail : Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0') + ':' + tail
}
const duration = (ms: number | null | undefined) => typeof ms === 'number' ? number(ms / 1000) + ' с' : '—'
const signed = (v: number) => (v > 0 ? '+' : '') + number(v, 2)
const name = (p: Poem) => escape(d.people.find((person) => person.id === p.poetId)!.name)
const title = (p: Poem) => escape(d.texts[p.id]?.title ?? p.label)
const average = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const ranked = (method: 'newScore' | 'oldScore') => [...d.event.poems].sort((a, b) => b[method] - a[method])
const newRanks = ranked('newScore')
const overall = average(newRanks.map((p) => p.newScore))
const oldAverage = average(newRanks.map((p) => p.oldScore))
const rankOf = (p: Poem) => newRanks.findIndex((a) => a.newScore === p.newScore) + 1
const people = d.people.filter((p) => p.role === 'poet').map((p) => {
  const poems = d.event.poems.filter((a) => a.poetId === p.id)
  return { ...p, poems, mean: average(poems.map((a) => a.newScore)), old: average(poems.map((a) => a.oldScore)) }
}).sort((a, b) => b.mean - a.mean)
const winner = newRanks[0]
const readStart = (p: Poem) => d.cues[p.id]?.startMs ?? p.endMs
const readLength = (p: Poem) => {
  const cue = d.cues[p.id]
  return typeof cue?.startMs === 'number' ? cue.endMs - cue.startMs : null
}
const key = (v: string) => {
  if (!/^[a-z0-9-]+$/.test(v)) { throw new Error('Недопустимый ключ ресурса') }
  return v
}
const media = (id: string) => './media/' + key(id) + (id.startsWith('poem-') ? '.mp3' : '.webp')
const seek = (p: Poem, reaction = false) => {
  const start = reaction ? p.onsetMs : readStart(p)
  if (start === null) { return '' }
  const end = reaction ? Math.min(start + 5000, d.event.durationMs) : d.cues[p.id].endMs
  const range = time(start) + ' – ' + time(end)
  return '<button type="button" class="button ' + (reaction ? 'outline' : '') + '" data-seek="' + start
    + '" data-end="' + end + '" data-label="' + title(p) + ' · ' + range + '">'
    + (reaction ? 'Реакция зала · 5 с' : 'К чтению · ' + time(start)) + '</button>'
}
const scoreBar = (n: number) => '<span class="track" aria-hidden="true"><i style="width:' + n + '%"></i></span>'
const metrics = (items: string[][]) =>
  '<dl class="metrics">' + items.map(([label, value]) =>
    '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>'
  ).join('') + '</dl>'
const verse = (p: Poem, limit?: number) => {
  const stanzas = d.texts[p.id]?.stanzas ?? []
  let index = 0
  const renderLine = (line: string) => {
    const id = p.id + '-line-' + index++
    if (!line.endsWith('[?]')) { return escape(line) }
    if (!d.media[id]) { throw new Error('Нет записи строки ' + id) }
    const label = 'Прослушать строку ' + index
    const text = line.slice(0, -3)
    const start = text.trimEnd().lastIndexOf(' ') + 1
    return escape(text.slice(0, start)) + '<span class="ending">' + escape(text.slice(start))
      + '<button type="button" class="line-clip" data-clip="' + media(id)
      + '" aria-label="' + label + '" title="' + label + '" aria-pressed="false">[?]</button></span>'
  }
  const visible = limit ? [stanzas.flat().slice(0, limit)] : stanzas
  return '<div class="verse">' + visible.map((s) => '<p>' + s.map(renderLine).join('<br>') + '</p>').join('') + '</div>'
}
const avatar = (id: string) =>
  '<img class="avatar" src="' + media(id + '-128') + '" width="54" height="54" alt="" loading="lazy">'
const titleBlock = (id: string, label: string, heading: string, copy?: string) =>
  '<header class="section-title" id="' + id + '"><p class="kicker">' + label + '</p><h2>' + heading + '</h2>'
  + (copy ? '<p>' + copy + '</p>' : '') + '</header>'
const ranking = newRanks.map((p) =>
  '<li class="rank-row"><span class="rank" data-rank>' + rankOf(p) + '</span>' + avatar(p.poetId) + '<div><a href="#'
  + key(p.id) + '">' + title(p) + '</a><small>' + name(p) + ' · ' + time(p.endMs)
  + '</small></div><div class="rank-points"><strong data-points>' + number(p.newScore, 2) + '</strong>'
  + scoreBar(p.newScore) + '</div></li>'
).map((row, i) =>
  row.replace(
    '<li class="rank-row">',
    '<li class="rank-row" data-old="' + newRanks[i].oldScore + '" data-new="' + newRanks[i].newScore + '">',
  )
).join('')
const poetRanking = people.map((p) =>
  '<li class="rank-row" data-new="' + p.mean + '" data-old="' + p.old + '"><span class="rank" data-rank>'
  + (people.findIndex((a) => a.mean === p.mean) + 1)
  + '</span>' + avatar(p.id) + '<div><a href="#poet-' + p.id + '">' + escape(p.name) + '</a><small>Стихов в записи · '
  + p.poems.length + '</small></div><div class="rank-points"><strong data-points>' + number(p.mean, 2) + '</strong>'
  + scoreBar(p.mean) + '</div></li>'
).join('')
const profile = people.map((p) =>
  '<article class="profile" id="poet-' + p.id + '"><img src="' + media(p.id + '-640')
  + '" alt="" width="160" height="160" loading="lazy"><div><h3>' + escape(p.name) + '</h3><p>Средний отклик · '
  + number(p.mean, 2) + '</p><ul>'
  + p.poems.map((a) => '<li><a href="#' + a.id + '">' + title(a) + '</a></li>').join('') + '</ul></div></article>'
).join('')
const textCards = d.event.poems.map((p) =>
  '<details class="poem" id="' + key(p.id) + '" data-author="' + key(p.poetId) + '"><summary><span><strong>' + title(p)
  + '</strong><small>' + name(p) + ' · Черновая расшифровка</small></span><b>' + number(p.newScore, 2)
  + '</b></summary><div class="poem-inner"><p class="muted">Черновая расшифровка со сцены. Нажмите [?], чтобы услышать спорную строку. Нажмите ещё раз, чтобы остановить запись.</p>'
  + verse(p)
  + metrics([['Чтение', duration(readLength(p))], ['Пауза до хлопков', duration(p.delayMs)], [
    'Изменение оценки',
    signed(p.newScore - p.oldScore),
  ]]) + (p.delayMs === null
    ? '<p>Момент начала хлопков не подтверждён. Ноль оставлен для сопоставимости расчётов.</p>'
    : '')
  + '<div class="buttons">' + seek(p) + (p.onsetMs !== null ? seek(p, true) : '') + (d.media[p.id]
    ? '<button class="button outline" type="button" data-audio="' + media(p.id) + '" data-label="' + title(p)
      + '">Выделенные хлопки</button>'
    : '')
  + '</div></div></details>'
).join('')
const bin = [0, 20, 40, 60, 80].map(
  (n) => [n, d.event.poems.filter((p) => p.newScore >= n && (p.newScore < n + 20 || n === 80)).length],
)
const scatter = (
  label: string,
  x: (p: Poem) => number | null,
  y: (p: Poem) => number | null,
  xl: string,
  yl: string,
) => {
  const points = d.event.poems.flatMap((p) => {
    const a = x(p), b = y(p)
    return a === null || b === null ? [] : [{ p, a, b }]
  })
  if (!points.length) { return '<article class="panel"><h3>' + label + '</h3><p>Нет данных</p></article>' }
  const a0 = Math.min(...points.map((v) => v.a)), a1 = Math.max(a0 + 1, ...points.map((v) => v.a))
  const b0 = Math.min(...points.map((v) => v.b)), b1 = Math.max(b0 + 1, ...points.map((v) => v.b))
  return '<article class="panel"><h3>' + label + '</h3><div class="scatter" aria-hidden="true">'
    + points.map(({ a, b }) =>
      '<i style="left:' + (3 + 94 * (a - a0) / (a1 - a0)) + '%;bottom:'
      + (5 + 90 * (b - b0) / (b1 - b0)) + '%"></i>'
    ).join('') + '</div><p class="axis">' + xl + ' · ' + yl + '</p><details><summary>Данные · ' + points.length
    + ' наблюдений</summary><table><thead><tr><th>Стихотворение</th><th>' + xl + '</th><th>' + yl
    + '</th></tr></thead><tbody>'
    + points.map(({ p, a, b }) =>
      '<tr><td><a href="#' + p.id + '">' + title(p) + '</a></td><td>' + number(a) + '</td><td>' + number(b)
      + '</td></tr>'
    ).join('') + '</tbody></table></details></article>'
}
const best = (items: Poem[], v: (p: Poem) => number, min = false) =>
  [...items].sort((a, b) => min ? v(a) - v(b) : v(b) - v(a))[0]
const delays = d.event.poems.filter((p) => p.delayMs !== null)
const full = d.event.poems.filter((p) => d.reactions[p.id] && !d.reactions[p.id].truncated)
const peaks = d.event.poems.filter((p) => typeof d.reactions[p.id]?.peak === 'number')
const textsKnown = d.event.poems.filter((p) => readLength(p) !== null)
const applause = (p: Poem) => d.reactions[p.id].activeMs
const poemAward = (heading: string, p: Poem | undefined, unit: (p: Poem) => string) =>
  p ? [heading, title(p), '#' + p.id, unit(p)] : [heading, 'Данных пока нет', '#charts', '—']
const growing =
  [...people].map((p) => ({ p, value: p.poems.at(-1)!.newScore - p.poems[0].newScore })).sort((a, b) =>
    b.value - a.value
  )[0]
const stable =
  [...people].map((p) => ({ p, value: Math.sqrt(average(p.poems.map((a) => (a.newScore - p.mean) ** 2))) })).sort((
    a,
    b,
  ) => a.value - b.value)[0]
const awards = [
  poemAward('Стих вечера', winner, (p) => number(p.newScore, 2)),
  ['Средний отклик', escape(people[0].name), '#poet-' + people[0].id, number(people[0].mean, 2)],
  poemAward('Мгновенная реакция', best(delays, (p) => p.delayMs!, true), (p) => duration(p.delayMs)),
  poemAward('Долгие овации', best(full, applause), (p) => duration(applause(p))),
  ['Подъём от первого к последнему', escape(growing.p.name), '#poet-' + growing.p.id, signed(growing.value)],
  ['Ровный отклик', escape(stable.p.name), '#poet-' + stable.p.id, 'σ ' + number(stable.value, 2)],
  poemAward(
    'Пик хлопков',
    best(peaks, (p) => d.reactions[p.id].peak!),
    (p) => number(d.reactions[p.id].peak!) + ' dBFS',
  ),
  poemAward('Отложенная реакция', best(delays, (p) => p.delayMs!), (p) => duration(p.delayMs)),
  poemAward('Лаконичный стих', best(textsKnown, (p) => readLength(p)!, true), (p) => duration(readLength(p))),
  poemAward('Самое длинное чтение', best(textsKnown, (p) => readLength(p)!), (p) => duration(readLength(p))),
].map(([heading, label, href, value]) =>
  '<article><p class="kicker">' + heading + '</p><a href="' + href + '">' + label + '</a><strong>' + value
  + '</strong></article>'
).join('')
const filters = '<div class="authors" hidden role="group" aria-label="Выбрать автора">'
  + people.map((p) =>
    '<button data-filter="' + key(p.id) + '" aria-pressed="false">' + avatar(p.id) + '<span>' + escape(p.name)
    + '</span></button>'
  ).join('') + '<button data-filter="" aria-pressed="true">Все авторы</button></div>'
const page =
  '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="description" content="Мёд Поэзии. Открытка с вечера, стихи, запись и отклик зала."><title>Мёд Поэзии · Как звучал вечер</title><link rel="stylesheet" href="./style.css"><script src="./site.js" defer></script></head><body><a href="#main" class="skip">К содержимому</a><header class="nav"><a class="wordmark" href="#top">Мёд Поэзии<span>Sound Check</span></a><button id="menu" aria-expanded="false" aria-controls="links" hidden>Разделы</button><nav id="links" aria-label="Разделы"><a href="#ratings">Рейтинг</a><a href="#poems">Стихи</a><a href="#screen">Запись</a><a href="#charts">Графики</a></nav></header><main id="main"><section class="hero" id="top"><div class="hero-content"><p class="kicker">Для команды Мёда Поэзии</p><h1>Как звучал<br>этот вечер<span class="pulse">.</span></h1><p>'
  + people.length + ' поэтов · ' + newRanks.length
  + ' стихотворений</p><div class="buttons"><a class="button" href="#highlight"'
  + (d.media[winner.id] ? ' data-preview="' + media(winner.id) + '"' : '')
  + '>Вспомнить вечер</a><a href="#screen">Открыть запись</a></div></div></section><div class="wrap"><div class="overview">'
  + metrics([['Авторы', String(people.length)], ['Стихотворения', String(newRanks.length)], [
    'Средний отклик',
    number(overall),
  ], ['В записи', time(d.event.durationMs)]])
  + '</div><section class="feature" id="highlight"><div class="feature-copy"><p class="kicker">Самый сильный отклик</p><h2>'
  + title(winner) + '</h2><p class="credit">' + name(winner) + '</p>' + verse(winner, 4) + '<div class="buttons">'
  + seek(winner) + '<a class="inline" href="#' + winner.id + '">Читать целиком →</a></div></div><figure><img src="'
  + media('stage-' + winner.poetId) + '" alt="Кадр выступления со сцены" loading="lazy"><figcaption>'
  + number(winner.newScore, 2) + ' <small>балла реакции</small></figcaption></figure></section><section>'
  + titleBlock(
    'ratings',
    'Реакция зала',
    'Рейтинги вечера',
    'В баллах слышна реакция зала на этой записи. У каждого стиха своя история.',
  )
  + '<div class="method-switch" role="group" aria-label="Окно оценки"><button type="button" aria-pressed="true" data-method="new">От начала хлопков</button><button type="button" aria-pressed="false" data-method="old">От конца чтения</button></div><p class="muted" id="method-current" aria-live="polite">Пять секунд с начала аплодисментов</p><div class="rating-grid"><article><h3>Стихотворения</h3><ol class="ranking poems-ranking" id="poem-ranking">'
  + ranking + '</ol></article><article><h3>Авторы</h3><ol class="ranking" id="poet-ranking">' + poetRanking
  + '</ol><p class="host">' + avatar('denis')
  + '<span><strong>Денис</strong><small>Ведущий вечера</small></span></p></article></div></section><section>'
  + titleBlock('awards', 'Что запомнилось', 'Моменты зала') + '<div class="awards">' + awards
  + '</div></section><section>'
  + titleBlock(
    'screen',
    'Вернуться в зал',
    'Запись вечера',
    'Видео остановится в конце выбранного фрагмента. Нажмите воспроизведение, чтобы повторить его.',
  )
  + '<button class="button outline" id="return" hidden></button><audio id="audio" controls hidden preload="none"></audio><div role="status" id="load"></div><button id="retry" class="button" hidden>Повторить</button><div class="video-frame"><video id="video" controls playsinline preload="none" poster="'
  + media('stage')
  + '" data-src="./media/evening.mp4"><p><a href="./media/evening.mp4">Открыть запись</a></p></video></div><div class="buttons"><button class="button" data-seek="0" data-label="Запись вечера">Смотреть весь вечер</button><span id="playing" role="status"></span></div><details class="chapters"><summary>Хронология чтений</summary><ol>'
  + d.event.poems.map((p) => '<li>' + seek(p) + '<a href="#' + p.id + '">' + title(p) + '</a></li>').join('')
  + '</ol></details></section><section>'
  + titleBlock('poems', 'Сборник', 'Все стихи вечера', 'Черновые расшифровки в порядке выступлений.')
  + filters
  + '<label class="filter">Найти в сборнике <input id="query" type="search" placeholder="Автор, название или строка"></label><p class="muted" id="found" aria-live="polite"></p><button class="button" id="reset" hidden>Сбросить фильтры</button><div class="poems">'
  + textCards + '</div></section><section>' + titleBlock('authors', 'Голоса вечера', 'Авторы')
  + '<div class="profiles">' + profile + '</div></section><section>'
  + titleBlock(
    'charts',
    'Зал в цифрах',
    'Графики',
    'По горизонтали и вертикали — показатели каждого выступления. Точные значения раскрываются в таблицах.',
  ) + '<div class="charts"><article class="panel"><h3>Распределение баллов</h3><ul class="bins">'
  + bin.map(([a, b]) =>
    '<li><span>' + a + '–' + (a + 20) + '</span>' + scoreBar(
      100 * b / Math.max(...bin.map((v) => v[1])),
    ) + '<b>' + b + '</b></li>'
  ).join('') + '</ul></article>' + scatter(
    'Время вечера',
    (p) => p.endMs / 60000,
    (p) => p.newScore,
    'Минута',
    'Балл',
  )
  + scatter(
    'Длительность чтения',
    (p) => readLength(p) === null ? null : readLength(p)! / 1000,
    (p) => p.newScore,
    'Чтение, с',
    'Балл',
  )
  + scatter(
    'Задержка реакции',
    (p) => p.delayMs === null ? null : p.delayMs / 1000,
    (p) => p.newScore,
    'Пауза, с',
    'Балл',
  )
  + scatter(
    'Громкость и длительность',
    (p) =>
      d.reactions[p.id]?.truncated || typeof d.reactions[p.id]?.activeMs !== 'number'
        ? null
        : d.reactions[p.id].activeMs / 1000,
    (p) => d.reactions[p.id]?.peak ?? null,
    'Хлопки, с',
    'Пик, dBFS',
  )
  + scatter(
    'Объём текста',
    (p) => d.texts[p.id]?.stanzas.flat().join(' ').match(/\p{L}+(?:[-‐‑]\p{L}+)*/gu)?.length ?? null,
    (p) => p.newScore,
    'Слов',
    'Балл',
  ) + '</div></section><section class="method">' + titleBlock('method', 'MC-175', 'Как мы считали')
  + '<p>Сравнили две точки отсчёта пяти секунд: конец чтения и начало хлопков. Средний балл изменился с '
  + number(oldAverage, 2) + ' до ' + number(overall, 2)
  + '. Если зал отреагировал с задержкой, часть реакции могла оказаться за пределами первого окна.</p><p>Голос оценивали с помощью Hybrid Demucs, хлопки отмечали по остаточному сигналу с помощью YAMNet. Аплодисменты при представлении поэтов исключили. Акустика помещения и положение камеры влияют на результат.</p></section></div></main><footer><div><strong>Мёд Поэзии</strong><p>Спасибо всем, кто читал, слушал и хлопал.</p></div><a href="#top">Наверх ↑</a></footer></body></html>'

await mkdir(join(output, 'media'), { recursive: true })
for (const [id, asset] of Object.entries(d.media)) {
  if (id.startsWith('example-')) { continue }
  if (!/^assets\/[a-f0-9]+\/[a-z0-9-]+\.(?:webp|mp3)$/.test(asset.path)) { throw new Error('Неверный путь к медиа') }
  await copyFile(join(source, asset.path), join(output, media(id)))
}
for (const file of ['style.css', 'site.js']) { await copyFile(join(import.meta.dir, file), join(output, file)) }
await writeFile(join(output, 'index.html'), page)
console.log('Готово: 39 стихов, 6 авторов, 38 отмеченных реакций.')
