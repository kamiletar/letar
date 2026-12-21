const { axes, buildBrief, coordinates, example, people, point, segments } = globalThis.teamBrief
const { members, stories, steps, blind, cues } = globalThis.teamCopy
const { names, definitions } = globalThis.teamCatalog
const byId = (id) => document.getElementById(id)
let ru = true
const profiles = example()
const included = new Set(people)
const selected = { all: 'DIR', both: 'MAC' }
const text = (words) => words[ru ? 0 : 1]
const t = (r, e) => ru ? r : e
const who = (id) => text(members[id][0])
const series = (id) => '<span class="hz-series ' + id + '">' + who(id) + '</span>'
const title = (code, hex) => names[code][(hex ? 2 : 0) + (ru ? 0 : 1)]
const alias = (code, hex) => hex && code === 'ANT' ? 'PSY' : code
const activeProfiles = () => people.filter((id) => included.has(id)).map((id) => profiles[id])
const fmt = (p) => p ? p.score + '%' : '—'
const position = (code, hex, percent) => {
  const { x, y } = coordinates(code, hex, percent)
  return [x.toFixed(2), y.toFixed(2)]
}
function marker(id, x, y) {
  if (id === 'ira') { return `<circle cx="${x}" cy="${y}" r="2.9"/>` }
  const d = id === 'mia' ? 'M0 -4 L4 0 L0 4 L-4 0Z' : 'M-3 -3 H3 V3 H-3Z'
  return `<path transform="translate(${x} ${y})" d="${d}"/>`
}

function diagram(mode, team) {
  const hex = mode === 'both'
  const codes = axes[mode]
  const groups = hex ? [axes.light, axes.dark] : [codes]
  const at = (c, n) => position(c, hex, n).join(',')
  const shape = (g, n) => g.map((c) => at(c, n)).join(' ')
  const rings = [25, 50, 75, 100].map((n) =>
    hex
      ? groups.map((g) => `<polygon points="${shape(g, n)}"/>`).join('')
      : `<circle cx="180" cy="180" r="${n * 1.35}"/>`
  ).join('')
  const spokes = codes.map((c) => `<path class="${c === selected[mode] ? 'picked' : ''}" d="M180 180 L${at(c, 100)}"/>`)
    .join('')
  const layers = team.map((profile) => {
    const { id } = profile
    const value = (c) => point(profile, c)?.score
    const lines = groups.map((g) => {
      const edges = segments(g, profile)
      if (edges.length === g.length) {
        return `<polygon points="${g.map((c) => at(c, value(c))).join(' ')}"/>`
      }
      return edges.map(([a, b]) => `<path d="M${at(a, value(a))} L${at(b, value(b))}"/>`).join('')
    }).join('')
    const dots = codes.filter((c) => point(profile, c)).map((c) => marker(id, ...position(c, hex, value(c)))).join('')
    return `<g class="${id}" data-layer="${id}"><g class="lines">${lines}</g><g class="dots">${dots}</g></g>`
  }).join('')
  const labels = codes.map((c) => {
    const [x, y] = position(c, hex, hex ? 115 : 116)
    return `<text x="${x}" y="${y}" data-axis="${c}" class="${c === selected[mode] ? 'picked' : ''}">${
      alias(c, hex)
    }</text>`
  }).join('')
  const desc = t(
    'Значения по каждой шкале есть в таблице под графиками.',
    'The table below the charts lists scores for every scale.',
  )
  return `<svg viewBox="0 0 360 360" role="img" aria-labelledby="heading-${mode}"><desc>${desc}</desc>
    <g class="grid">${rings}${spokes}</g>${layers}<g class="labels">${labels}</g></svg>`
}

function chart(mode, team) {
  const hex = mode === 'both'
  const code = selected[mode]
  const options = axes[mode].map((c) =>
    `<option value="${c}" ${c === code ? 'selected' : ''}>${alias(c, hex)} · ${title(c, hex)}</option>`
  ).join('')
  const heading = hex ? t('Светлая и тёмная триады', 'Light and dark triads') : t('Радар личности', 'Personality radar')
  const sub = hex
    ? t('Светлая ↑ HUM, KAN, FAI · Тёмная ↓ PSY, NAR, MAC', 'Light ↑ HUM, KAN, FAI · Dark ↓ PSY, NAR, MAC')
    : t('Все 27 шкал · от 0 в центре до 100% на краю', 'All 27 scales · 0 at the centre, 100% at the rim')
  const readings = team.map((p) => `<div class="${p.id}"><span>${who(p.id)}</span><b>${fmt(point(p, code))}</b></div>`)
    .join('')
  return `<article class="chart" id="${mode}">
    <h3 class="hz-title" id="heading-${mode}">${heading}</h3><p class="hz-note">${sub}</p>
    ${diagram(mode, team)}
    <select id="scale-${mode}" class="hz-field" aria-label="${t('Шкала', 'Scale')} · ${heading}">${options}</select>
    <p class="hz-note definition">${
    hex && code === 'ANT' ? t('PSY соответствует ANT на радаре. ', 'PSY is ANT on the radar. ') : ''
  }${text(definitions[code])}</p>
    <div class="readings" aria-live="polite">${readings}</div></article>`
}

function choose(mode, code, fromStory = false) {
  selected[mode] = code
  byId(mode).outerHTML = chart(mode, activeProfiles())
  byId('scale-' + mode).focus({ preventScroll: true })
  if (fromStory) { byId(mode).scrollIntoView({ block: 'center' }) }
}

function details(team) {
  const columns = team.map((p) => `<th scope="col" class="${p.id}">${who(p.id)}</th>`).join('')
  const rows = axes.all.map((c) => {
    const cells = team.map((p) => {
      const value = point(p, c)
      return `<td>${fmt(value)}<small>${value ? 'n = ' + value.count : t('Нет данных', 'No data')}</small></td>`
    }).join('')
    return `<tr><th scope="row">${c}<small>${title(c, false)}</small></th>${cells}</tr>`
  }).join('')
  return `<p class="hz-note">${
    t(
      'n — число ответов по шкале. На триадах PSY соответствует ANT. При недостаточном покрытии оставляем разрыв. Измеренный ноль показываем как 0%.',
      'n is the number of answers per scale. PSY stands for ANT in the triads. Insufficient coverage leaves a gap. A measured zero appears as 0%.',
    )
  }</p>
    <table><thead><tr><th scope="col">${t('Шкала', 'Scale')}</th>${columns}</tr></thead><tbody>${rows}</tbody></table>`
}

function evidence(p, compact = false) {
  const hex = axes.both.includes(p.code)
  const label = alias(p.code, hex)
  const target = hex ? 'both' : 'all'
  const detail = compact ? label : text(cues[p.code]) + ' (' + label + ')'
  const caption = who(p.id) + ' · ' + detail + ' ' + fmt(p)
  return `<button class="basis ${p.id}" data-mode="${target}" data-code="${p.code}" aria-label="${caption} · ${
    t('Показать на графике', 'Show on chart')
  }"><span>${caption}</span> <span aria-hidden="true">↗</span></button>`
}

function roles(team) {
  const columns = team.map((p) => {
    const step = steps[p.code]
    return `<article class="step" data-person="${p.id}">${series(p.id)}
      <h3 class="hz-title">${text(step.title)}</h3><p>${text(step.action)}</p>
      <blockquote class="hz-quote">${text(step.line)}</blockquote>${evidence(p)}</article>`
  }).join('')
  return `<p class="hz-kicker">${t('Один вариант распределения работы', 'One way to share the work')}</p>
    <p class="hz-lead">${
    t(
      'Здесь могут дополнить друг друга внимание к деталям, забота о коллегах и готовность быстро попробовать идею. Если соединить эти три подхода, можно проверить афишу на одном оттиске и сохранить за всеми право голоса.',
      'Careful checks, consideration for colleagues and a willingness to experiment may work well together. A single proof lets the team test the poster while keeping everyone involved.',
    )
  }</p>
    <div class="steps">${columns}</div>`
}

function gap({ code, evidence: points }) {
  const item = blind[code]
  return `<article class="hz-panel gap">
    <div><p class="hz-kicker">${t('Слепая зона', 'Blind spot')}</p><h3 class="hz-title">${text(item.title)}</h3></div>
    <div><p>${text(points.length === 2 && item.pair ? item.pair : item.why)}</p><p><strong>${
    t('Что попробовать', 'Try this')
  }</strong> · ${text(item.action)}</p>
    <div class="hz-row">${points.map((p) => evidence(p, true)).join('')}</div></div></article>`
}

function pairStory({ first, second, rule }) {
  const s = stories[rule]
  const voice = (p, words) =>
    `<div class="voice">${series(p.id)}<blockquote class="hz-quote">${text(words)}</blockquote></div>`
  return `<article class="pair" data-story="${rule}">
    <div class="story"><p class="hz-kicker">${who(first.id)} ${t('и', 'and')} ${who(second.id)}</p>
      <h4 class="hz-title">${text(s.title)}</h4>
      <p><strong>${t('Сильная сторона', 'Strength')}</strong> · ${text(s.plus)}</p>
      <p><strong>${t('Риск', 'Risk')}</strong> · ${text(s.risk)}</p>
      <div class="hz-row">${evidence(first)}${evidence(second)}</div>
    </div><div class="voices">${voice(first, s.first)}${voice(second, s.second)}</div>
  </article>`
}

function render() {
  const team = activeProfiles()
  const result = buildBrief(team)
  const count = team.length
  document.documentElement.lang = ru ? 'ru' : 'en'
  document.title = t('Архетест · Команда', 'Archetest · Team')
  const brand = byId('brand')
  brand.src = '../../src/theme/horizon/identity/logo-' + document.documentElement.lang + '-'
    + document.body.dataset.horizon + '.svg'
  brand.alt = t('Архетест', 'Archetest')
  byId('theme').textContent = document.body.dataset.horizon === 'night' ? t('Светлая', 'Light') : t('Тёмная', 'Dark')
  byId('language').textContent = t('EN', 'RU')
  byId('demo').textContent = t('Команда · пример отчёта', 'Team · sample report')
  byId('title').innerHTML = t('Как работать <em>вместе</em>', 'Working <em>together</em>')
  byId('scene').textContent = result.team && result.blindSpot?.code === 'KAN'
    ? t(
      'Вместе вы можете быстро проверить идею и заметить детали. Слабое место — договориться, кто отправит афишу в печать.',
      'Together you can test an idea quickly and catch the details. But who has the final say on sending the poster to print?',
    )
    : t(
      'Сравнение профилей на примере общей задачи — подготовить афишу к печати.',
      'Compare profiles as colleagues prepare a poster for print.',
    )
  byId('jump').textContent = t('К графикам ↓', 'View charts ↓')
  byId('read').textContent = t('Что делать каждому', 'Steps for each person')
  byId('graphs').textContent = t('Профили рядом', 'Profiles side by side')
  byId('hint').textContent = t(
    'Вымышленные профили. Нажмите на имя, чтобы убрать или вернуть участника.',
    'Sample profiles. Select a name to remove or restore a person.',
  )
  byId('roster').innerHTML = people.map((id) =>
    `<button id="toggle-${id}" class="hz-chip" aria-pressed="${included.has(id)}" data-id="${id}">${
      series(id)
    }<span class="job">${text(members[id][1])}</span></button>`
  ).join('')
  byId('notice').textContent = count >= 2
    ? ''
    : t(
      'Для сравнения нужны хотя бы два профиля. Верните участника по имени.',
      'Choose at least two profiles to compare them.',
    )
  byId('plots').innerHTML = count ? ['all', 'both'].map((m) => chart(m, team)).join('') : ''
  byId('table').hidden = !count
  byId('table-title').textContent = t('Все баллы и число ответов', 'All scores and answer counts')
  byId('values').innerHTML = count ? details(team) : ''
  byId('practice-title').textContent = t('От эскиза до печати', 'From draft to print')
  byId('practice').hidden = count < 2
  byId('read').hidden = count < 2
  const empty = '<p>'
    + t('Пока мало оснований для совместной рекомендации.', 'There is not enough evidence for joint guidance yet.')
    + '</p>'
  const lead = result.team ? roles(result.team) : ''
  const shared = result.blindSpot ? gap(result.blindSpot) : ''
  const pairs = result.pairs.length
    ? `<h3 class="hz-chapter">${t('Разговор вдвоём', 'Working in pairs')}</h3><p class="hz-note">${
      t(
        'Возможные ситуации и примеры фраз. Нажмите на балл, чтобы увидеть шкалу.',
        'Possible situations and sample phrases. Select a score to see the scale.',
      )
    }</p>${result.pairs.map(pairStory).join('')}`
    : ''
  const uncovered = count * (count - 1) / 2 - result.pairs.length
  const partial = uncovered && result.pairs.length
    ? '<p class="hz-note">'
      + t(
        'Для части пар нет подходящего сочетания открытых шкал.',
        'Some pairs have no matching pattern among their shared scores.',
      ) + '</p>'
    : ''
  byId('analysis').innerHTML = count < 2 ? '' : (lead + shared + pairs + partial || empty)
  byId('method').textContent = t(
    'Основа разбора — шкалы открытых профилей. Названия шкал не являются диагнозами. Сценарии и реплики стоит проверить в работе. Сроки и каналы связи команда определяет сама.',
    'This reading uses shared profile scores. Scale names are not diagnoses. Try out the scenarios and phrases in practice. The team sets its own deadlines and channels.',
  )
}

byId('theme').onclick = () => {
  document.body.dataset.horizon = document.body.dataset.horizon === 'night' ? 'paper' : 'night'
  render()
}
byId('language').onclick = () => {
  ru = !ru
  render()
}
byId('roster').onclick = (event) => {
  const id = event.target.closest('button')?.dataset.id
  if (!id) { return }
  if (included.has(id)) { included.delete(id) }
  else { included.add(id) }
  render()
  byId('toggle-' + id).focus({ preventScroll: true })
  if (included.size >= 2) {
    byId('notice').textContent = t('Профилей в сравнении — ', 'Profiles in this comparison · ') + included.size
  }
}
byId('analysis').onclick = (event) => {
  const item = event.target.closest('button')?.dataset
  if (item) { choose(item.mode, item.code, true) }
}
byId('plots').onchange = (event) => {
  const select = event.target
  choose(select.closest('article').id, select.value)
}
byId('plots').onclick = (event) => {
  const code = event.target.dataset.axis
  if (code) { choose(event.target.closest('article').id, code) }
}
render()
