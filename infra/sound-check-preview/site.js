const $ = (selector) => document.querySelector(selector)
const mobile = matchMedia('(max-width:670px)')
const reduce = matchMedia('(prefers-reduced-motion:reduce)')
const field = $('#query')
const menu = $('#menu')
const links = $('#links')
const hero = $('.hero')
const dock = links.cloneNode(true)
dock.removeAttribute('id')
dock.className = 'dock'
dock.setAttribute('aria-label', 'Быстрый переход')
document.body.append(dock)
const sections = [...dock.children].map((a) => [a, $(a.hash).closest('section')])
function showMenu(open) {
  menu.hidden = !mobile.matches
  links.hidden = mobile.matches && !open
  menu.setAttribute('aria-expanded', String(open))
}
showMenu(false)
menu.onclick = () => showMenu(links.hidden)
links.onclick = () => showMenu(false)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.hidden && !links.hidden) {
    showMenu(false)
    menu.focus()
  }
})
field.addEventListener('blur', () => requestAnimationFrame(positionDock))
function positionDock() {
  dock.hidden = !mobile.matches || hero.getBoundingClientRect().bottom > 0 || document.activeElement === field
    || !!document.fullscreenElement
  if (dock.hidden) { return }
  for (const [link, section] of sections) {
    const rect = section.getBoundingClientRect()
    if (rect.top <= 60 && rect.bottom > 60) { link.setAttribute('aria-current', 'location') }
    else { link.removeAttribute('aria-current') }
  }
}
mobile.onchange = () => {
  showMenu(false)
  positionDock()
}
for (const event of ['scroll', 'resize', 'focusin', 'focusout', 'fullscreenchange', 'pageshow']) {
  window.addEventListener(event, positionDock)
}
positionDock()
const video = document.querySelector('#video')
const audio = document.querySelector('#audio')
const playing = document.querySelector('#playing')
const target = document.querySelector('#screen')
const label = (value) => {
  playing.textContent = value || 'Запись вечера'
}
function bringPlayer() {
  const destination = mobile.matches && !back.hidden ? back : target
  destination.scrollIntoView({ block: 'start', behavior: 'instant' })
}
const preview = $('[data-preview]')
const pulse = $('.pulse')
const sampleLabel = 'Услышать зал · 5 с'
if (preview) {
  const sample = document.createElement('button')
  sample.dataset.sample = preview.dataset.preview
  sample.className = 'button'
  sample.textContent = sampleLabel
  sample.setAttribute('aria-pressed', 'false')
  preview.before(sample)
  preview.className = ''
  preview.textContent = 'К стиху вечера'
}
let activeClip = null
function stopClip() {
  if (!activeClip) { return }
  const { player, button, context, frame, timer } = activeClip
  activeClip = null
  player.pause()
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  context?.close().catch(() => {})
  button.setAttribute('aria-pressed', 'false')
  button.style.removeProperty('--progress')
  if (button.dataset.sample) {
    button.textContent = sampleLabel
    pulse.classList.remove('live')
    pulse.removeAttribute('style')
  } else { button.title = button.getAttribute('aria-label') }
}
function meter(clip) {
  const { player, button } = clip
  const sample = !!button.dataset.sample
  if (sample) { pulse.classList.add('live') }
  if (reduce.matches) { return }
  let analyser, values, level = 0
  if (sample && window.AudioContext) {
    try {
      const ctx = new AudioContext()
      clip.context = ctx
      if (ctx.state === 'running') {
        analyser = ctx.createAnalyser()
        analyser.fftSize = 512
        values = new Uint8Array(analyser.fftSize)
        analyser.connect(ctx.destination)
        ctx.createMediaElementSource(player).connect(analyser)
      }
    } catch {
      analyser = null
    }
  }
  function update() {
    if (activeClip !== clip || reduce.matches) { return }
    if (player.duration) {
      button.style.setProperty('--progress', Math.min(1, player.currentTime / (sample ? 5 : player.duration)))
    }
    if (analyser) {
      analyser.getByteTimeDomainData(values)
      const energy = values.reduce((sum, v) => sum + (v - 128) ** 2, 0) / values.length
      level = .78 * level + .22 * Math.min(1, Math.sqrt(energy) / 14)
      pulse.style.setProperty('--scale', 1 + .18 * level)
      pulse.style.setProperty('--alpha', .35 + .6 * level)
    }
    clip.frame = requestAnimationFrame(update)
  }
  update()
}
function toggleClip(button) {
  const replay = activeClip?.button === button
  stopClip()
  clearRequest()
  $('.clip-error')?.remove()
  if (replay) { return }
  video.pause()
  audio.pause()
  const player = new Audio(button.dataset.clip || button.dataset.sample)
  const clip = { button, player }
  activeClip = clip
  button.setAttribute('aria-pressed', 'true')
  if (button.dataset.sample) {
    button.textContent = 'Остановить'
    const limit = () => {
      if (activeClip !== clip) { return }
      clearTimeout(clip.timer)
      if (player.currentTime >= 5) { stopClip() }
      else if (!player.paused) { clip.timer = setTimeout(limit, Math.max(10, (5 - player.currentTime) * 1000)) }
    }
    player.onplaying = player.ontimeupdate = limit
  } else { button.title = 'Остановить фрагмент' }
  meter(clip)
  const failed = () => {
    if (activeClip !== clip) { return }
    stopClip()
    const error = document.createElement('span')
    error.className = 'clip-error'
    error.setAttribute('role', 'alert')
    error.textContent = ' Не удалось загрузить звук. Нажмите ещё раз.'
    button.after(error)
  }
  player.onended = () => {
    if (activeClip === clip) { stopClip() }
  }
  player.onerror = failed
  player.play().catch(failed)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopClip() }
})

document.addEventListener('toggle', (event) => {
  if (!event.target.open && activeClip && event.target.contains(activeClip.button)) { stopClip() }
}, true)
window.addEventListener('pagehide', stopClip)
function loadVideo() {
  if (!video.getAttribute('src')) { video.src = video.dataset.src }
}
let segment = null
let stopTimer
function checkSegment() {
  clearTimeout(stopTimer)
  if (!segment || video.seeking || !video.readyState) { return }
  const remaining = segment.end - video.currentTime
  if (remaining <= 0) {
    video.pause()
    if (remaining < -0.05) { video.currentTime = segment.end }
  } else if (video.currentTime < segment.start - 0.05) {
    video.currentTime = segment.start
  } else if (!video.paused && video.playbackRate > 0) {
    stopTimer = setTimeout(checkSegment, Math.max(20, remaining * 1000 / video.playbackRate))
  }
}
for (const event of ['playing', 'timeupdate', 'seeked', 'ratechange', 'pause']) {
  video.addEventListener(event, checkSegment)
}
const back = $('#return')
const statusLine = $('#load')
const retry = $('#retry')
let origin, request
function clearRequest() {
  if (request) {
    clearTimeout(request.timer)
    request.events.abort()
    request = null
  }
  statusLine.textContent = ''
  retry.hidden = true
}
function playChoice(button) {
  clearRequest()
  stopClip()
  video.pause()
  audio.pause()
  const { seek, end, label: caption, audio: src } = button.dataset
  audio.hidden = !src
  $('.video-frame').hidden = !!src
  const player = src ? audio : video
  const current = { button, events: new AbortController() }
  request = current
  const options = { signal: current.events.signal }
  const message = (text = '', failed = false) => {
    if (request !== current) { return }
    clearTimeout(current.timer)
    statusLine.textContent = text
    retry.hidden = !failed
  }
  const loading = () => {
    message()
    current.timer = setTimeout(() => message('Загружаем фрагмент…'), 600)
  }
  const failure = () => message('Не удалось открыть запись', true)
  player.addEventListener('error', () => {
    if (player.error) { failure() }
  }, options)
  player.addEventListener('waiting', () => {
    if (!player.paused && !player.error) { loading() }
  }, options)
  player.addEventListener('playing', () => {
    if (!player.paused) { message() }
  }, options)
  player.addEventListener('pause', () => {
    if (player.paused && !player.error && retry.hidden && current.timer) { message() }
  }, options)
  label(caption)
  loading()
  if (src) {
    audio.src = src
  } else {
    if (video.error) { video.load() }
    loadVideo()
    const start = Number(seek) / 1000
    clearTimeout(stopTimer)
    segment = end ? { start, end: Number(end) / 1000 } : null
    video.currentTime = start
  }
  player.focus({ preventScroll: true })
  player.play().catch((error) => {
    if (request !== current || error.name === 'AbortError') { return }
    if (error.name === 'NotAllowedError') { message('Нажмите воспроизведение в плеере.') }
    else { failure() }
  })
}
retry.onclick = () => {
  if (request) { playChoice(request.button) }
}
back.onclick = () => {
  clearRequest()
  video.pause()
  audio.pause()
  const { button, y } = origin
  back.hidden = true
  origin = null
  if (!button.getClientRects().length) {
    field.focus()
    return
  }
  button.focus({ preventScroll: true })
  window.scrollBy({ top: button.getBoundingClientRect().top - y, behavior: 'instant' })
}
document.addEventListener('click', (event) => {
  const clip = event.target.closest('button[data-clip],button[data-sample]')
  if (clip) { return toggleClip(clip) }
  const button = event.target.closest('button[data-seek],button[data-audio]')
  if (!button) { return }
  origin = button.dataset.seek === '0' ? null : { button, y: button.getBoundingClientRect().top }
  back.hidden = !origin
  back.textContent = button.closest('.poem') ? 'Вернуться к стиху' : 'Вернуться к выбору'
  playChoice(button)
  bringPlayer()
})

video.addEventListener('play', () => {
  if (!video.paused) {
    if (segment && video.currentTime >= segment.end - 0.05) { video.currentTime = segment.start }
    stopClip()
    audio.pause()
  }
})
audio.addEventListener('play', () => {
  if (!audio.paused) {
    stopClip()
    video.pause()
  }
})
const ranking = $('#poem-ranking')
const more = document.createElement('button')
more.id = 'more'
more.className = 'button outline'
more.setAttribute('aria-controls', ranking.id)
ranking.tabIndex = -1
ranking.after(more)
let expanded = false
function fold() {
  const count = ranking.children.length
  more.hidden = !mobile.matches || count <= 5
  more.setAttribute('aria-expanded', String(expanded))
  more.textContent = expanded ? 'Свернуть рейтинг' : 'Все ' + count + ' стихотворений'
  ranking.classList.toggle('short', !expanded)
}
more.onclick = () => {
  expanded = !expanded
  fold()
  if (!expanded) {
    ranking.focus({ preventScroll: true })
    ranking.scrollIntoView({ behavior: 'instant', block: 'start' })
  }
}
mobile.addEventListener('change', fold)
fold()
function reorder(list, method) {
  const rows = [...list.children]
  const animate = !reduce.matches && !!list.animate
  const before = new Map()
  for (const row of rows) {
    const rect = row.getBoundingClientRect()
    const visible = rect.height && rect.bottom > 0 && rect.top < innerHeight
    before.set(row, {
      place: Number(row.querySelector('[data-rank]').textContent),
      y: visible ? rect.top : null,
      width: row.querySelector('.track i').offsetWidth,
    })
  }
  list.getAnimations?.({ subtree: true }).forEach((effect) => effect.cancel())
  rows.sort((a, b) => Number(b.dataset[method]) - Number(a.dataset[method]))
  let previous, place = 0
  rows.forEach((row, index) => {
    const score = Number(row.dataset[method])
    if (score !== previous) { place = index + 1 }
    previous = score
    const shift = before.get(row).place - place
    const rank = row.querySelector('[data-rank]')
    rank.textContent = place
    let delta = row.querySelector('.delta')
    if (!delta) {
      delta = document.createElement('small')
      delta.className = 'delta'
      row.querySelector('.rank-points').append(delta)
    }
    delta.textContent = shift ? (shift > 0 ? '↑ ' : '↓ ') + Math.abs(shift) : 'без изменений'
    delta.setAttribute(
      'aria-label',
      shift ? (shift > 0 ? 'Подъём на ' : 'Снижение на ') + Math.abs(shift) : 'Место без изменений',
    )
    row.querySelector('[data-points]').textContent = score.toLocaleString('ru-RU', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    row.querySelector('.track i').style.width = score + '%'
    list.append(row)
  })
  if (!animate) { return }
  for (const row of rows) {
    const rect = row.getBoundingClientRect()
    if (!rect.height || rect.bottom < 0 || rect.top >= innerHeight) { continue }
    const old = before.get(row)
    const bar = row.querySelector('.track i')
    const timing = { duration: 280, easing: 'ease-out' }
    if (old.y !== null) {
      row.animate([{ transform: 'translateY(' + (old.y - rect.top) + 'px)' }, { transform: 'none' }], timing)
    }
    if (bar.offsetWidth) {
      bar.animate([{ transform: 'scaleX(' + old.width / bar.offsetWidth + ')' }, { transform: 'scaleX(1)' }], timing)
    }
  }
}
for (const button of document.querySelectorAll('[data-method]')) {
  button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') { return }
    const method = button.dataset.method
    for (const node of document.querySelectorAll('[data-method]')) {
      node.setAttribute('aria-pressed', String(node === button))
    }
    $('#method-current').textContent = method === 'new'
      ? 'Пять секунд с начала аплодисментов'
      : 'Пять секунд с конца чтения'
    for (const list of document.querySelectorAll('.ranking')) { reorder(list, method) }
  }
}
for (const graph of document.querySelectorAll('.scatter')) {
  const panel = graph.parentElement
  const dots = [...graph.children]
  const rows = panel.querySelectorAll('tbody tr')
  const headings = panel.querySelectorAll('th')
  const info = document.createElement('div')
  info.className = 'selection'
  info.innerHTML =
    '<div aria-live="polite" aria-atomic="true"><strong></strong><p></p></div><div class="steps"><button aria-label="Назад">←</button><a>Читать стих</a><button aria-label="Далее">→</button></div>'
  graph.nextElementSibling.after(info)
  let index = 0
  function select(next) {
    dots[index].classList.remove('selected')
    index = (next + dots.length) % dots.length
    dots[index].classList.add('selected')
    const row = rows[index]
    info.querySelector('strong').textContent = (index + 1) + ' / ' + rows.length + ' · ' + row.cells[0].textContent
    info.querySelector('p').textContent = [1, 2].map((i) => headings[i].textContent + ': ' + row.cells[i].textContent)
      .join(' · ')
    info.querySelector('a').href = row.querySelector('a').href
  }
  graph.onclick = (e) => {
    const distances = dots.map((dot) => {
      const r = dot.getBoundingClientRect()
      return Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY)
    })
    select(distances.indexOf(Math.min(...distances)))
  }
  info.querySelector('button').onclick = () => select(index - 1)
  info.querySelector('button:last-child').onclick = () => select(index + 1)
  select(0)
}
let author = ''
const filters = $('.authors')
filters.hidden = false
function choose(id) {
  author = id
  for (const button of filters.children) { button.setAttribute('aria-pressed', String(button.dataset.filter === id)) }
  filter()
}
filters.onclick = (e) => {
  const option = e.target.closest('[data-filter]')
  if (option) { choose(option.dataset.filter) }
}
$('#reset').onclick = () => {
  field.value = ''
  choose('')
  field.focus()
}

const norm = (value) => value.toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ').trim()

function filter() {
  let count = 0
  const query = norm(field.value)
  document.querySelectorAll('.poem').forEach((card) => {
    card.hidden = (!!author && card.dataset.author !== author) || !norm(card.textContent).includes(query)
    if (card.hidden && activeClip && card.contains(activeClip.button)) { stopClip() }
    if (!card.hidden) { count++ }
  })
  document.querySelector('#found').textContent = 'Найдено: ' + count + ' из '
    + document.querySelectorAll('.poem').length
  $('#reset').hidden = count !== 0
}
field.addEventListener('input', filter)
function openPoem() {
  const card = document.getElementById(location.hash.slice(1))
  if (!card?.classList.contains('poem')) { return }
  if (card.hidden) {
    if (!norm(card.textContent).includes(norm(field.value))) { field.value = '' }
    choose(author === card.dataset.author ? author : '')
  }
  card.open = true
  card.scrollIntoView({ block: 'start' })
}
window.addEventListener('hashchange', openPoem)
openPoem()

filter()
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]')
  if (link && link.hash === location.hash && link.hash.startsWith('#poem-')) { openPoem() }
})
