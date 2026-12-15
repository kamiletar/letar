const video = document.querySelector('#video')
const audio = document.querySelector('#audio')
const playing = document.querySelector('#playing')
const target = document.querySelector('#screen')
const label = (value) => {
  playing.textContent = value || 'Запись вечера'
}
const bringPlayer = () => target.scrollIntoView({ block: 'start', behavior: 'instant' })
function loadVideo() {
  if (!video.getAttribute('src')) { video.src = video.dataset.src }
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-seek], button[data-audio]')
  if (!button) { return }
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
  video.currentTime = seconds
  video.focus({ preventScroll: true })
  video.play().catch(() => {})
})
video.addEventListener('play', () => audio.pause())
audio.addEventListener('play', () => video.pause())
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
