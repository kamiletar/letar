const video = document.querySelector('#video')
const audio = document.querySelector('#audio')
const playing = document.querySelector('#playing')
const target = document.querySelector('#screen')
const label = (value) => {
  playing.textContent = value || 'Запись вечера'
}
const bringPlayer = () => target.scrollIntoView({ block: 'start', behavior: 'instant' })
let activeClip = null
function stopClip() {
  if (!activeClip) { return }
  const { player, button } = activeClip
  activeClip = null
  player.pause()
  button.setAttribute('aria-pressed', 'false')
  button.title = button.getAttribute('aria-label')
}
function toggleClip(button) {
  const replay = activeClip?.button === button
  stopClip()
  document.querySelector('.clip-error')?.remove()
  if (replay) { return }
  video.pause()
  audio.pause()
  const player = new Audio(button.dataset.clip)
  activeClip = { player, button }
  button.setAttribute('aria-pressed', 'true')
  button.title = 'Остановить фрагмент'
  const failed = () => {
    if (activeClip?.player !== player) { return }
    stopClip()
    const error = document.createElement('span')
    error.className = 'clip-error'
    error.setAttribute('role', 'alert')
    error.textContent = ' Не удалось загрузить звук. Нажмите ещё раз.'
    button.after(error)
  }
  player.addEventListener('ended', () => {
    if (activeClip?.player === player) { stopClip() }
  })
  player.addEventListener('error', failed)
  player.play().catch(failed)
}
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
document.addEventListener('click', (event) => {
  const clip = event.target.closest('button[data-clip]')
  if (clip) { return toggleClip(clip) }
  const button = event.target.closest('button[data-seek], button[data-audio]')
  if (!button) { return }
  stopClip()
  bringPlayer()
  label(button.dataset.label)
  if (button.dataset.audio) {
    video.pause()
    audio.hidden = false
    audio.src = button.dataset.audio
    audio.play().catch(() => {})
    audio.focus({ preventScroll: true })
    return
  }
  audio.pause()
  audio.hidden = true
  loadVideo()
  const seconds = Number(button.dataset.seek) / 1000
  clearTimeout(stopTimer)
  segment = button.dataset.end ? { start: seconds, end: Number(button.dataset.end) / 1000 } : null
  video.currentTime = seconds
  video.focus({ preventScroll: true })
  video.play().catch(() => {})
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
for (const button of document.querySelectorAll('[data-method]')) {
  button.addEventListener('click', () => {
    const method = button.dataset.method
    document.querySelectorAll('[data-method]').forEach((node) =>
      node.setAttribute('aria-pressed', String(node === button))
    )
    document.querySelector('#method-current').textContent = method === 'new'
      ? 'Пять секунд с начала аплодисментов'
      : 'Пять секунд с конца чтения'
    for (const list of document.querySelectorAll('.ranking')) {
      const rows = [...list.children].sort((a, b) => Number(b.dataset[method]) - Number(a.dataset[method]))
      let previous, place = 0
      rows.forEach((row, index) => {
        const score = Number(row.dataset[method])
        if (score !== previous) { place = index + 1 }
        previous = score
        row.querySelector('[data-rank]').textContent = place
        row.querySelector('[data-points]').textContent = score.toLocaleString('ru-RU', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
        row.querySelector('.track i').style.width = score + '%'
        list.append(row)
      })
    }
  })
}
const norm = (value) => value.toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ').trim()
const field = document.querySelector('#query')
function filter() {
  let count = 0
  const query = norm(field.value)
  document.querySelectorAll('.poem').forEach((card) => {
    card.hidden = !norm(card.textContent).includes(query)
    if (card.hidden && activeClip && card.contains(activeClip.button)) { stopClip() }
    if (!card.hidden) { count++ }
  })
  document.querySelector('#found').textContent = query ? 'Найдено: ' + count : ''
}
field.addEventListener('input', filter)
function openPoem() {
  const card = document.getElementById(location.hash.slice(1))
  if (!card?.classList.contains('poem')) { return }
  if (card.hidden) {
    field.value = ''
    filter()
  }
  card.open = true
  card.scrollIntoView({ block: 'start' })
}
window.addEventListener('hashchange', openPoem)
openPoem()
