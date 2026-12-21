// Данные Анны и Марка вымышлены. Порядок осей соответствует характеру и гексаграмме Архетеста.
const axes = [
  ['PAR', 'Бдительность', 46, 68, 'Насколько вы насторожены в общении и замечаете возможный подтекст.'],
  [
    'SZD',
    'Самодостаточность',
    82,
    39,
    'Насколько вам привычно опираться на себя и восстанавливать силы в одиночестве.',
  ],
  ['SZT', 'Необычные связи', 54, 41, 'Склонность замечать неожиданные связи, образы и совпадения.'],
  ['ANT', 'Отношение к риску', 27, 31, 'Готовность рисковать и учитывать последствия своих действий для других.'],
  ['BOR', 'Сила переживаний', 62, 75, 'Как ярко могут ощущаться перемены настроения и вероятность отвержения.'],
  ['HIS', 'Выразительность', 32, 78, 'Насколько естественно показывать чувства и искать эмоциональный отклик.'],
  ['NAR', 'Признание', 46, 57, 'Как много для вас значит, что другие замечают и ценят ваши достижения.'],
  ['AVD', 'Чувствительность к оценке', 67, 35, 'Насколько желание избежать критики может мешать первому шагу.'],
  ['DEP', 'Опора на близких', 35, 72, 'Насколько вам важно получить поддержку при принятии решения.'],
  ['OBC', 'Добросовестность', 74, 64, 'Внимание к деталям, срокам и договорённостям.'],
]
const triads = [
  ['HUM', 'Гуманизм', 84, 76, 'Внимание к чувствам и достоинству других людей.'],
  [
    'MAC',
    'Макиавеллизм',
    28,
    46,
    'Склонность продумывать реакции других людей и использовать влияние для своих целей.',
  ],
  ['FAI', 'Вера в людей', 49, 69, 'Склонность доверять людям и ожидать от них добрых намерений.'],
  ['ANT', 'Психопатия', 27, 31, 'Отношение к социальным правилам, риску и последствиям своих поступков для других.'],
  [
    'KAN',
    'Кантианство',
    73,
    86,
    'Готовность уважать чужой выбор и придерживаться принципов, даже когда это требует усилий.',
  ],
  ['NAR', 'Нарциссизм', 46, 57, 'Значимость признания, восхищения и ощущения собственной исключительности.'],
  ['SAD', 'Садизм', 12, 18, 'Отношение к чужому дискомфорту, в том числе в шутках и соперничестве.'],
  ['MAS', 'Мазохизм', 54, 39, 'Готовность терпеть неудобства и откладывать свои потребности ради других.'],
]

const byId = (id) => document.getElementById(id)
const list = (selector) => Array.from(document.querySelectorAll(selector))
const pages = list('.sheet')
byId('chapters').addEventListener('change', (event) => {
  location.hash = event.target.value
})
function updateChapter() {
  byId('chapters').value = pages.findLast((sheet) => sheet.getBoundingClientRect().top < innerHeight * 0.36)?.id
    || 'start'
}
window.addEventListener('scroll', updateChapter, { passive: true })
updateChapter()
byId('print').onclick = () => window.print()

let notice
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    byId('toast').textContent = 'Скопировано'
    clearTimeout(notice)
    notice = setTimeout(() => {
      byId('toast').textContent = ''
    }, 2200)
  } catch {
    window.prompt('Скопируйте текст', text)
  }
}
for (const button of list('[data-phrase]')) {
  button.onclick = () => copy(button.previousElementSibling.textContent.slice(1, -1))
}

// Значения в справочнике всегда совпадают с подключённой темой.
function lightness(hex) {
  const linear = hex.slice(1).match(/../g).map((pair) => {
    const n = parseInt(pair, 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}
for (const panel of list('.palette')) {
  const style = getComputedStyle(panel)
  const token = (key) => style.getPropertyValue('--hz-' + key).trim().toUpperCase()
  const contrast = (a, b) => {
    const pair = [a, b].map((key) => lightness(token(key))).sort((x, y) => y - x)
    return ((pair[0] + 0.05) / (pair[1] + 0.05)).toFixed(1).replace('.', ',') + '∶1'
  }
  for (const button of panel.querySelectorAll('[data-token]')) {
    const hex = token(button.dataset.token)
    button.querySelector('b').textContent = hex
    button.title = 'Скопировать ' + hex
    button.onclick = () => copy(hex)
  }
  panel.querySelector('.ratios').textContent = 'Текст на фоне ' + contrast('ink', 'page') + '   ·   Текст кнопки '
    + contrast('action', 'on-action')
}

const darkScreen = matchMedia('(prefers-color-scheme: dark)')
function applyTheme() {
  const mode = byId('theme').querySelector(':checked').value
  byId('controls').dataset.horizon = mode === 'auto' ? (darkScreen.matches ? 'night' : 'paper') : mode
}
byId('theme').onchange = applyTheme
darkScreen.addEventListener('change', applyTheme)
const form = byId('sample')
form.onsubmit = (event) => {
  event.preventDefault()
  const answer = form.querySelector(':checked')
  byId('status').textContent = answer
    ? 'Вы выбрали «' + answer.parentElement.textContent.trim() + '».'
    : 'Выберите один из вариантов.'
  byId('status').className = 'hz-note ' + (answer ? 'hz-success' : 'hz-error')
}
form.onreset = form.onchange = () => {
  byId('status').className = 'hz-note'
  byId('status').textContent = 'Демонстрация без отправки ответов.'
}
byId('caption').oninput = (event) => {
  const valid = Boolean(event.target.value.trim())
  event.target.setAttribute('aria-invalid', String(!valid))
  byId('name-help').className = 'hz-note ' + (valid ? 'hz-success' : 'hz-error')
  byId('name-help').textContent = valid
    ? 'Имя указано. Оно останется на этой странице.'
    : 'Укажите имя, чтобы подписать пример.'
}

// Здесь сокращённый демонстрационный набор, в приложении расчёт остаётся у модели профиля.
let isTriad = false
const select = byId('axis')
function draw() {
  const data = isTriad ? triads.slice(0, 6) : axes
  const count = data.length
  const chosen = data[select.selectedIndex]
  const point = (index, percent) => {
    const angle = 2 * Math.PI * index / count
    return [1.34 * percent * Math.sin(angle), -1.34 * percent * Math.cos(angle)].map((n) => n.toFixed(1))
  }
  const groups = isTriad ? [[0, 2, 4], [1, 3, 5]] : [data.map((_, index) => index)]
  const grid = [25, 50, 75, 100].map((level) =>
    '<circle r="' + (1.34 * level) + '" fill="none" stroke="var(--hz-rule)"/>'
  ).join('')
  const spokes = data.map(([code], index) => {
    const [x, y] = point(index, 100)
    const [tx, ty] = point(index, 117)
    return `<path d="M0 0L${x} ${y}" stroke="var(--hz-rule)"/><text x="${tx}" y="${ty}" class="${
      code === chosen[0] ? 'lit' : ''
    }">${code}</text>`
  }).join('')
  function series(column) {
    const self = column === 2
    const line = groups.map((indices) => {
      const coords = indices.map((i) => point(i, data[i][column]).join(',')).join(' ')
      return `<polygon points="${coords}" fill="currentColor" fill-opacity=".11" stroke="currentColor" stroke-width="2" stroke-dasharray="${
        self ? 'none' : '5 4'
      }"/>`
    }).join('')
    const dots = data.map((row, i) => {
      const [x, y] = point(i, row[column])
      return self ? `<circle cx="${x}" cy="${y}" r="3.3"/>` : `<path d="M${x} ${y}m0 -4 4 4 -4 4 -4 -4z"/>`
    }).join('')
    return `<g class="hz-${self ? 'self' : 'peer'}" fill="currentColor">${line}${dots}</g>`
  }
  const title = isTriad ? 'Триады, шесть осей' : 'Фрагмент радара, десять осей'
  byId('diagram').innerHTML = '<title id="chart-name">' + title + '. Баллы Анны и Марка приведены в таблице.</title>'
    + grid + spokes + series(2) + series(3)
  byId('plot-note').textContent = title + ' · вымышленные данные'
  const [code, label, first, second, description] = chosen
  byId('value').innerHTML = `<h4 class="hz-title">${label}</h4><div class="hz-row">
    <span class="hz-self">Анна <b class="hz-score">${first}%</b></span>
    <span class="hz-peer">Марк <b class="hz-score">${second}%</b></span></div>
    <p>${description}</p><p class="hz-note">${code} · по 7 ответов у каждого</p>`
}
function switchGraph(triad) {
  isTriad = triad
  const values = isTriad ? triads : axes
  select.replaceChildren(
    ...values.slice(0, isTriad ? 6 : 10).map(([code, name]) => new Option(name + ' · ' + code, code)),
  )
  select.selectedIndex = isTriad ? 0 : 1
  for (const button of list('[data-plot]')) {
    button.setAttribute('aria-pressed', String((button.dataset.plot === 'triad') === triad))
  }
  byId('rows').innerHTML = values.map(([code, name, a, b], i) =>
    `<tr><th scope="row">${isTriad && i > 5 ? 'Отдельно · ' : ''}${name} (${code})</th><td>${a}</td><td>${b}</td></tr>`
  ).join('')
  draw()
}
for (const button of list('[data-plot]')) {
  button.onclick = () => switchGraph(button.dataset.plot === 'triad')
}
select.onchange = draw
switchGraph(false)
