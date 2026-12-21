// Локальная выставка. Все кадры используют один и тот же набор вымышленных результатов.
const ideas = [
  [
    'Портрет',
    'Иллюстрированный журнал',
    'От главной мысли к деталям характера. Иллюстрация связывает личный портрет с парным.',
  ],
  [
    'Орбита',
    'Интерактивный атлас',
    'Начните с контура. Выберите шкалу, чтобы понять, что стоит за цифрами каждого человека.',
  ],
  [
    'Два берега',
    'Рассказ по главам',
    'Одна ситуация в двух перспективах. Сначала можно узнать себя в истории, затем проверить её по графикам.',
  ],
  [
    'Модуль',
    'Графический отчёт',
    'Шкалы можно быстро сопоставить по длине полос. Рядом — смысл различий и практические шаги.',
  ],
  [
    'Реплики',
    'Карточки диалога',
    'Сначала слышны голоса участников. Выберите ситуацию и попробуйте, какими словами можно начать разговор.',
  ],
  [
    'Горизонт',
    'Портрет, история и карта',
    'Портрет переходит в пейзаж. Выберите ситуацию, чтобы увидеть её с двух сторон и найти связанную шкалу на радаре.',
  ],
]
const total = ideas.length
const pageNames = ['Результаты', 'Совместимость']
const studio = document.getElementById('studio')
let lastOffset = 0
const two = (n) => String(n).padStart(2, '0')
const iconBack =
  '<svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1.5 1.5h6v6h-6zM10.5 1.5h6v6h-6zM1.5 10.5h6v6h-6zM10.5 10.5h6v6h-6z"/></svg>'
const frame = (n, p, preview = false) =>
  `<iframe title="${ideas[n - 1][0]} · ${pageNames[p]}" data-n="${n}" data-p="${p}" ${
    preview ? 'inert tabindex="-1"' : ''
  }></iframe>`
function prepareFrame(el, mini) {
  const n = Number(el.dataset.n), p = Number(el.dataset.p)
  el.onload = () => {
    const doc = el.contentDocument
    el.goToSection = window.mountScreen(doc, n, Boolean(p), (target) => {
      const parts = location.hash.slice(1).split('-')
      parts[1] = target
      location.hash = parts.join('-')
    })
    if (mini) {
      const parent = el.parentElement
      const fit = () => {
        el.style.transform = 'scale(' + parent.clientWidth / el.offsetWidth + ')'
      }
      fit()
      observer.observe(parent)
    } else { observer.observe(el.parentElement) }
  }
  el.srcdoc =
    `<!doctype html><html lang="ru"><head><meta charset="utf-8"><link rel="stylesheet" href="screens.css"></head><body class="d${n} ${
      p ? 'pair' : 'solo'
    }"></body></html>`
}
const observer = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const f = target.querySelector('iframe')
    if (!f?.offsetWidth) { continue }
    if (target.classList.contains('print')) {
      f.style.transform = 'scale(' + target.clientWidth / f.offsetWidth + ')'
      continue
    }
    const scaled = target.closest('.split:not(.phone)') && innerWidth > 740
    if (!scaled) {
      f.removeAttribute('style')
      continue
    }
    const ratio = Math.min(target.clientWidth / 1360, 1)
    f.style.width = 100 / ratio + '%'
    f.style.height = 100 / ratio + '%'
    f.style.transform = 'scale(' + ratio + ')'
  }
})
function renderGallery() {
  observer.disconnect()
  const [, first, pg, other, phone] = location.hash.match(/^#([1-9]\d*)-([01])(?:-([1-9]\d*))?(-m)?$/) || []
  const n = Number(first) <= total ? Number(first) : 0, p = Number(pg), b = Number(other) <= total ? Number(other) : 0
  const isMini = !n
  const link = (a = n, page = p, second = b, small = phone) =>
    '#' + a + '-' + page + (second ? '-' + second : '') + (small ? '-m' : '')
  const choice = (val, side) =>
    `<select aria-label="${side === 0 ? 'Первый вариант' : 'Второй вариант'}" data-slot="${side}">${
      ideas.map(([name], idx) =>
        `<option value="${idx + 1}" ${idx + 1 === val ? 'selected' : ''}>${two(idx + 1)} · ${name}</option>`
      ).join('')
    }</select>`
  if (isMini) {
    studio.innerHTML = `<div class="wall">
  <header><div class="title"><span class="studioMark">Ψ</span><strong>Архетест</strong> <span>Арт-дирекшн</span></div><a class="compare" href="#6-1-1">Сравнить рядом ↗</a></header>
  <div class="intro"><h1>Шесть направлений</h1><p>Два экрана, одна вымышленная пара. Открой любой макет, чтобы попробовать графики, прочитать советы и посмотреть версию для телефона.</p></div>
  <nav>${
      ideas.map(([name], i) => `<button data-jump="${i + 1}"><span>${two(i + 1)}</span> ${name}</button>`).join('')
    }</nav>
  ${
      ideas.map(([name, kind, desc], i) =>
        `<section id="idea${i + 1}"><div class="caption"><div><small>${
          two(i + 1)
        } &nbsp;/&nbsp; ${kind}</small><h2>${name}</h2></div><p>${desc}</p></div>
  <div class="tiles">${
          pageNames.map((label, idx) =>
            `<a href="${link(i + 1, idx)}"><div class="print">${
              frame(i + 1, idx, true)
            }</div><div class="label">${label} <span>Открыть ↗</span></div></a>`
          ).join('')
        }</div></section>`
      ).join('')
    }</div>`
    for (const button of studio.querySelectorAll('button[data-jump]')) {
      button.onclick = () =>
        document.getElementById('idea' + button.dataset.jump).scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        })
    }
    requestAnimationFrame(() => window.scrollTo(0, lastOffset))
  } else {
    if (studio.querySelector('.wall')) { lastOffset = window.scrollY }
    studio.innerHTML = `<div class="desk ${phone ? 'phone' : ''} ${b ? 'split' : ''}"><div class="tools">
   <a class="overview" href="#all" aria-label="Все концепции">${iconBack}<span>Все варианты</span></a>
   <div class="selectors">${choice(n, 0)}${
      b
        ? choice(b, 1)
        : `<a href="${link(n === 1 ? total : n - 1)}" aria-label="Предыдущая концепция">←</a><a href="${
          link(n % total + 1)
        }" aria-label="Следующая концепция">→</a>`
    }</div>
   <div class="pages">${
      pageNames.map((x, j) => `<a href="${link(n, j)}" class="${j === p ? 'active' : ''}">${x}</a>`).join('')
    }</div>
   <select class="jumpTo" aria-label="Открыть раздел"><option value="" disabled selected>К разделу</option><option value="start">Начало</option><option value="reading">Советы</option><option value="radar">Радар</option><option value="triads">Триады</option></select>
   <div class="view"><a class="size" href="${link(n, p, b, !phone)}">${phone ? 'Шире' : 'Телефон'}</a>
   <a href="${link(n, p, b ? 0 : n % total + 1)}">${b ? 'Оставить один' : 'Сравнить'}</a></div>
   </div>
   <div class="stage">${
      [n, ...(b ? [b] : [])].map((v) =>
        `<div class="surface">${b ? `<strong>${two(v)} &nbsp; ${ideas[v - 1][0]}</strong>` : ''}<div class="viewport">${
          frame(v, p)
        }</div></div>`
      ).join('')
    }</div>
   </div>`
    const jump = studio.querySelector('.jumpTo')
    jump.onchange = () => {
      studio.querySelectorAll('iframe').forEach((f) => f.goToSection?.(jump.value, Boolean(b)))
      jump.value = ''
    }
    for (const select of studio.querySelectorAll('[data-slot]')) {
      select.onchange = () => {
        location.hash = select.dataset.slot === '0' ? link(+select.value) : link(n, p, +select.value)
      }
    }
  }
  document.title = n ? ideas[n - 1][0] + ' · ' + pageNames[p] + ' · Архетест' : 'Архетест · Шесть направлений'
  studio.querySelectorAll('iframe').forEach((el) => prepareFrame(el, isMini))
}
window.addEventListener('hashchange', renderGallery)
renderGallery()
