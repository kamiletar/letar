// Локальный прототип. В разметку попадают только статические примеры из example.js.
const { scales, character, triads, readings, stories } = window.profileExample
const variants = ['Обзор', 'Главы', 'Вкладки', 'Синтез']
const combined = variants.indexOf('Синтез')
const switches = document.querySelector('#variants')
const scene = document.querySelector('#scene')
const gallery = document.querySelector('main')
const compact = matchMedia('(max-width: 1279px)')
const panels = variants.map((label, index) => {
  const panel = document.createElement('article')
  panel.setAttribute('aria-label', label)
  panel.innerHTML = `<h2 class="variant">${label}</h2><div class="phone"></div>`
  gallery.append(panel)
  switches.insertAdjacentHTML('beforeend', `<button data-index="${index}">${label}</button>`)
  return panel.querySelector('.phone')
})
const screens = ['profile', 'after', 'home', 'guest']
const initial = new URLSearchParams(location.hash.slice(1))
const start = screens.includes(initial.get('screen')) ? initial.get('screen') : 'profile'
let active = variants.findIndex((_, i) => String(i + 1) === initial.get('v'))
if (active < 0) { active = combined }
const stacks = variants.map(() => [{ page: start }])
const topView = (index) => stacks[index].at(-1)
const format = (code) => scales[code][1] === null ? 'Нет данных' : scales[code][1] + '%'
const nameOf = (code) => scales[code][0]
const kicker = (text) => `<p class="hz-kicker">${text}</p>`
const title = (text) => `<h2 class="hz-chapter">${text}</h2>`
const sub = (text) => `<h3 class="hz-title">${text}</h3>`
const note = (text) => `<p class="hz-note">${text}</p>`
const copy = (text) => `<p class="hz-copy">${text}</p>`
const button = (page, text, style = 'hz-link') => `<button class="${style}" data-go="${page}">${text}</button>`
const next = (page, text) => button(page, text + ' →', 'hz-button')
const row = (page, label, hint = '') =>
  button(
    page,
    `<span>${label}${hint ? `<small>${hint}</small>` : ''}</span><span class="chevron" aria-hidden="true">›</span>`,
    'row',
  )
const block = (content) => `<div class="block">${content}</div>`
const group = (content) => `<div class="group">${content}</div>`
const sceneKeys = Object.keys(stories)
const scaleLink = (code) => row('scale/' + code, nameOf(code), `${code} · ${format(code)} · Ответов ${scales[code][2]}`)
const hero = `<div class="landscape" role="img" aria-label="Анна на фоне горного пейзажа"></div>`

function traitRows(expanded) {
  const rows = character.slice(0, expanded ? 10 : 3).map((code) => {
    const [name, score, count] = scales[code]
    const hint = count < 5 ? `<small>Пока мало ответов · ${count}</small>` : ''
    return button(
      'scale/' + code,
      `<span>${name}${hint}
        <svg class="bar" viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 1H100" stroke="var(--hz-rule)" stroke-width="2"/>
          <path d="M0 1H${score}" stroke="currentColor" stroke-width="2"/>
        </svg></span>
        <span class="hz-score">${format(code)}</span><span class="chevron" aria-hidden="true">›</span>`,
      'row trait',
    )
  }).join('')
  return `<div class="traits">${rows}<button class="hz-link" aria-expanded="${expanded}" data-action="expand">
    ${expanded ? 'Свернуть до трёх ↑' : 'Показать все 10 черт ↓'}</button></div>`
}

function traitDetail(code, view) {
  const [name, , count, definition] = scales[code]
  const reading = readings[code]
  const related = sceneKeys.find((key) => stories[key].codes.includes(code))
  let coverage = 'Доля возможных баллов по этой шкале. У разных черт разное число вопросов.'
  if (count === 0) { coverage = 'На эту тему пока нет ответов. На радаре здесь разрыв.' }
  else if (count < 5) {
    coverage =
      'По трём ответам легко получить случайный результат. Для первого разбора нужны ещё два ответа по этой шкале.'
  } else if (code === 'HYI') { coverage = 'Получены все 9 ответов. Оценка остаётся предварительной из-за длины шкалы.' }
  else if (count < 15) { coverage = 'Пока это предварительная оценка.' }
  const intro = block(
    kicker('Шкала ' + code) + title(name)
      + `<p class="value">${format(code)} <small>Ответов ${count}</small></p>` + copy(definition)
      + note(coverage) + button('radar/' + code, 'Показать на радаре →', 'hz-chip'),
  )
  const connection = related ? row('story/' + related, stories[related].title) : ''
  if (view && reading) {
    return intro + chapterList(view, [
      ['Как это проявляется', copy(reading[0])],
      ['Когда помогает', copy(reading[1])],
      ['Что учесть', copy(reading[2])],
      ['Что попробовать', copy(reading[3]) + connection],
    ])
  }
  return intro + (reading
    ? block(
      sub('Как это может выглядеть') + copy(reading[0])
        + sub('Когда помогает') + copy(reading[1]) + sub('Что учесть') + copy(reading[2]),
    )
      + `<div data-horizon="paper">${block(sub('Что попробовать') + copy(reading[3]))}</div>`
    : '')
    + (related ? block(kicker('В сочетании с другой чертой') + connection) : '')
}

function story(key, view) {
  const item = stories[key]
  if (view) {
    const intro = block(
      kicker('Возможное сочетание') + title(item.title) + copy(item.lead)
        + (item.limit ? note(item.limit) : ''),
    )
    return intro + chapterList(view, [
      ['Что легко упустить', copy(item.cost)],
      [
        'Что попробовать',
        copy(item.step) + `<div class="hz-voice hz-self"><p class="hz-quote">«${item.voice}»</p></div>`
        + button('guide/' + key, 'Инструкция ко мне →', 'hz-chip'),
      ],
      [
        'Откуда эта мысль',
        copy(item.explanation) + group(item.codes.map(scaleLink).join(''))
        + button('radar/' + item.codes[0], 'К графикам →', 'hz-chip'),
      ],
    ]) + block(button('stories', 'Все ситуации →'))
  }
  return block(
    kicker('Возможное объяснение') + title(item.title) + copy(item.lead)
      + (item.limit ? note(item.limit) : '') + sub('Что легко упустить') + copy(item.cost),
  )
    + `<div data-horizon="paper">${
      block(
        sub('Что попробовать') + copy(item.step)
          + `<p class="hz-quote">«${item.voice}»</p>` + button('guide/' + key, 'Инструкция ко мне →'),
      )
    }</div>`
    + block(
      sub('Откуда эта мысль') + copy(item.explanation) + group(item.codes.map(scaleLink).join(''))
        + button('radar/' + item.codes[0], 'К графикам →', 'hz-chip'),
    )
}

const allStories = () => group(sceneKeys.map((key) => row('story/' + key, stories[key].title)).join(''))
const materials = () =>
  group(
    row('guide/quiet', 'Инструкция ко мне', 'Как объяснить близким, что мне помогает')
      + row('changes', 'Что изменилось', 'После последнего прохождения'),
  )
const portrait = 'В тишине вам проще обдумать идею. А когда всё сложилось, хочется разделить радость с кем-то ещё.'
const prompt = () =>
  `<div class="feature">${
    kicker('Возможное сочетание')
    + sub(stories.quiet.title) + button('story/quiet', 'Разобрать ситуацию →')
  }</div>`
const radarLink = button('radar/SZD', 'К графикам →', 'hz-chip')
const traitHead = `<div class="line">${sub('Характер') + radarLink}</div>`
function overview(view) {
  return hero + block(
    kicker('Профиль Анны') + title('Коротко обо мне') + copy(portrait)
      + traitHead + traitRows(!!view.expanded) + prompt()
      + group(
        row('stories', 'Как сочетаются черты', 'Три жизненные ситуации')
          + row('triads/HUM', 'Светлая и тёмная триады'),
      ) + materials(),
  )
}

function chapters(view) {
  const chapters = [
    [
      'Что я узнаю в себе',
      prompt() + group(row('story/pause', stories.pause.title) + row('story/plan', stories.plan.title)),
    ],
    ['Какой у меня характер', traitRows(!!view.expanded)],
    ['Что видно на графиках', group(row('radar/SZD', 'Радар', 'Все 27 шкал') + row('triads/HUM', 'Обе триады'))],
    ['Как рассказать обо мне', group(sceneKeys.map((key) => row('guide/' + key, guideNames[key])).join(''))],
    ['Что изменилось', changes()],
  ]
  return block(
    kicker('Личный разбор Анны') + title('Как я устроена')
      + copy(portrait) + radarLink,
  ) + chapterList(view, chapters)
}

function chapterList(view, chapters) {
  const current = view.chapter ?? 0
  const sequential = view.page === 'profile'
  return `<div class="chapters">${
    chapters.map(([name, body], i) => {
      const open = i === current
      const next = !sequential && current >= 0 && i === current + 1
      return `<section><button class="section-title" data-chapter="${i}" aria-expanded="${open}">
        <span>${name}</span><span aria-hidden="true">${open ? '−' : next ? '↓' : '+'}</span></button>
        ${
        open
          ? `<div class="inset">${body}${
            sequential && i + 1 < chapters.length
              ? `<button class="hz-link" data-chapter="${i + 1}">Дальше · ${chapters[i + 1][0]} ↓</button>`
              : ''
          }</div>`
          : ''
      }</section>`
    }).join('')
  }</div>`
}

function portraitTab() {
  return block(
    kicker('Анна · мой портрет') + title('В своём ритме') + copy(portrait)
      + sub('Если близкий сейчас занят') + copy(stories.quiet.step)
      + `<div class="hz-voice hz-self"><p class="hz-quote">«${stories.quiet.voice}»</p></div>`
      + button('story/quiet', 'Откуда эта мысль →', 'hz-chip') + sub('Ещё о себе')
      + group(
        row('story/pause', stories.pause.title)
          + row('story/plan', stories.plan.title) + row('changes', 'Что изменилось'),
      ),
  )
}

function synthesis(view) {
  const cover = `<div class="portrait-cover">${kicker('Анна') + title('Мой профиль')}</div>`
  const intro = `<div class="intro">${copy(portrait) + button('story/quiet', 'Как это проявляется →')}</div>`
  return cover + block(
    intro + sub('Характер') + traitRows(!!view.expanded)
      + group(row('changes', 'Что изменилось', 'После последнего прохождения')),
  )
}

const guideNames = { quiet: 'Когда я увлечена', pause: 'После ссоры', plan: 'За общим делом' }
function guide(key) {
  return block(
    kicker('Инструкция ко мне') + title(guideNames[key])
      + `<p class="hz-quote">«${stories[key].guide}»</p>` + note('Черновик для себя. Его видите только вы.')
      + button('story/' + key, 'Почему это может помочь →') + sub('Другие главы')
      + group(sceneKeys.filter((item) => item !== key).map((item) => row('guide/' + item, guideNames[item])).join('')),
  )
}

function changes() {
  return group(
    row('scale/ALX', 'Стало больше данных', 'Распознавание чувств · было 13 ответов, стало 17')
      + row('story/pause', 'Новое сочетание', stories.pause.title)
      + row('guide/pause', 'Новая глава инструкции', 'После ссоры')
      + row('scale/DEP', 'Что ещё уточнить', 'Опора на других · пока 3 ответа'),
  )
}

function scenario(page) {
  if (page === 'home') {
    return hero + block(
      kicker('Личный кабинет') + title('С возвращением, Анна')
        + copy('В вашем профиле появился разбор того, почему бывает трудно вернуться к разговору.')
        + next('profile', 'Мой профиль') + group(
          row('after', 'Что нового после теста')
            + row('guide/quiet', 'Инструкция ко мне') + row('compare', 'Совместимость', 'Последнее сравнение с Марком')
            + row('test', 'Продолжить тест'),
        ),
    )
  }
  if (page === 'after') {
    return block(
      kicker('Результат сохранён') + title('Что нового в профиле')
        + copy('Теперь ответов о чувствах достаточно, чтобы сопоставить их с реакцией на оценку.')
        + changes() + next('profile', 'Открыть профиль') + button('test', 'Продолжить тест', 'hz-chip'),
    )
  }
  if (page === 'changes') { return block(kicker('Последнее прохождение') + title('Что изменилось') + changes()) }
  if (page === 'guest') {
    return hero + block(
      kicker('Архетест') + title('В чём ваша сила и когда она мешает?')
        + copy('Ответьте, как вы поступаете в знакомых ситуациях. Узнайте, что вам помогает и что стоит попробовать.')
        + next('test', 'Начать тест') + note('Около 10–15 минут. Можно без регистрации.')
        + row('profile', 'Пример профиля Анны', 'Посмотреть до начала теста'),
    )
  }
  if (page === 'test') {
    return block(
      kicker('Граница макета') + title('Начало теста')
        + copy('Здесь открывается основной тест. В макете можно сразу посмотреть, как изменился профиль Анны.')
        + next('after', 'Посмотреть итог'),
    )
  }
  if (page === 'compare') {
    return block(
      kicker('Пример совместимости') + title('Анна и Марк')
        + copy('Анне бывает нужна пауза, а Марку важно понять, когда разговор продолжится.')
        + sub('Анне') + copy('Предложите время и сами вернитесь к разговору, даже если ещё не во всём разобрались.')
        + sub('Марку') + copy('Скажите, что вы рядом. Дайте Анне побыть в тишине до оговорённого времени.')
        + button('story/pause', 'К разбору Анны →'),
    )
  }
}

function diagram(selected, isTriad) {
  const axes = isTriad ? triads : Object.keys(scales)
  function point(index, radius) {
    const angle = index * 2 * Math.PI / axes.length
    return [160 + Math.sin(angle) * radius, 160 - Math.cos(angle) * radius]
  }
  const rings = [30, 60, 90, 120].map((r) => `<circle cx="160" cy="160" r="${r}"/>`).join('')
  const points = axes.map((code, i) => {
    const score = scales[code][1]
    if (score === null) { return null }
    return point(i, 1.2 * (isTriad ? Math.max(8, score) : score))
  })
  const grid = axes.map((code, i) =>
    `<path d="M160 160L${point(i, 120)}" class="${code === selected ? 'selected' : ''}"/>`
  ).join('')
  // Пропуски разрывают линию. В триадах — две отдельные фигуры.
  const data = isTriad
    ? [0, 1].map((parity) =>
      `<polygon class="${parity ? 'shadow' : 'light'}"
      points="${points.filter((_, i) => i % 2 === parity).join(' ')}"/>`
    ).join('')
    : points.map((p, i) => {
      const other = points[(i + 1) % axes.length]
      return p && other ? `<path class="edge" d="M${p}L${other}"/>` : ''
    }).join('')
  const labels = axes.map((code, i) => {
    const [x, y] = point(i, 142)
    const p = points[i]
    const color = isTriad && i % 2 ? 'shadow' : 'light'
    return `<g data-axis="${code}" class="${code === selected ? 'selected' : color}">
      ${p ? `<circle cx="${p[0]}" cy="${p[1]}" r="${code === selected ? 5 : 2.6}"/>` : ''}
      <circle cx="${x}" cy="${y}" r="${isTriad ? 23 : 16}" fill="transparent"/>
      <text text-anchor="middle" x="${x}" y="${y + 4}">${code}</text></g>`
  }).join('')
  return `<svg class="chart" viewBox="0 0 320 320" aria-hidden="true">
    <g class="grid">${rings}${grid}</g>${data}${labels}</svg>`
}

function chart(view) {
  const [mode, code] = view.page.split('/')
  const isTriad = mode === 'triads'
  const axes = isTriad ? triads : Object.keys(scales)
  const options = axes.map((axis) =>
    `<option value="${axis}" ${axis === code ? 'selected' : ''}>${axis} · ${nameOf(axis)}</option>`
  )
  const legend = isTriad
    ? '<div class="line"><span class="hz-series hz-self">Светлая</span><span class="hz-series hz-peer">Тёмная</span></div>'
    : note('Анна · 0–100%. Разрыв линии означает, что ответов пока нет.')
  return block(
    title('Мои графики')
      + `<div class="line modes"><button class="hz-chip" data-chart="radar" aria-pressed="${!isTriad}">Радар</button>
    <button class="hz-chip" data-chart="triads" aria-pressed="${isTriad}">Триады</button></div>`
      + diagram(code, isTriad) + legend
      + `<select class="hz-field" aria-label="Выберите шкалу">${options.join('')}</select>`
      + `<div aria-live="polite">${
        row('scale/' + code, format(code) + ' · О шкале', scales[code][3] + ' Ответов ' + scales[code][2])
      }</div>`
      + (isTriad ? note('Вершины у центра слегка разнесены для наглядности. Точный балл смотрите в списке.') : '')
      + `<details ${view.table ? 'open' : ''}><summary>Все значения · ${axes.length}</summary>${
        group(axes.map(scaleLink).join(''))
      }</details>`,
  )
}

const tabs = [['profile', 'Портрет'], ['traits', 'Характер'], ['radar/SZD', 'Графики'], ['guide/quiet', 'Близким']]
const combinedTabs = [tabs[0], ['stories', 'Ситуации'], tabs[2], tabs[3]]

function screen(index, view) {
  const [page, key] = view.page.split('/')
  if (page === 'profile') { return [overview, chapters, portraitTab, synthesis][index](view) }
  if (page === 'traits') {
    return block(
      kicker('Профиль Анны') + title('Характер') + traitRows(!!view.expanded)
        + group(row('stories', 'Как сочетаются черты')),
    )
  }
  if (page === 'scale') { return traitDetail(key, index === combined ? view : undefined) }
  if (page === 'stories') { return block(title('Как сочетаются черты') + allStories()) }
  if (page === 'story') { return story(key, index === combined ? view : undefined) }
  if (page === 'guide') { return guide(key) }
  if (page === 'radar' || page === 'triads') { return chart(view) }
  return scenario(page)
}

function render(index) {
  const panel = panels[index]
  const stack = stacks[index]
  const view = topView(index)
  const back = stack.length > 1
    ? '<button class="hz-link" data-action="back">← Назад</button>'
    : '<img width="112" alt="Архетест" src="../../src/theme/horizon/identity/logo-ru-night.svg">'
  const home = view.page === 'home' || view.page === 'guest'
    ? ''
    : button(stack[0].page === 'guest' ? 'guest' : 'home', 'Главная', 'home')
  const navigation = index === combined ? combinedTabs : tabs
  const withTabs = (index === 2 || index === combined) && stack.some((item) => item.page === 'profile')
    && !['home', 'guest', 'test', 'compare', 'after'].includes(view.page)
  const footer = withTabs
    ? `<nav class="tabs" aria-label="Разделы профиля">${
      navigation.map(([page, label], i) =>
        `<button data-tab="${page}" ${i === (view.tab ?? 0) ? 'aria-current="page"' : ''}>${label}</button>`
      ).join('')
    }</nav>`
    : ''
  panel.innerHTML = `<div class="reader" tabindex="-1"><div class="topline">${back}${home}</div>
    ${screen(index, view)}</div>${footer}`
  panel.querySelector('.reader').scrollTop = view.scroll || 0
}

function display() {
  panels.forEach((panel, index) => {
    panel.parentElement.hidden = compact.matches && active !== index
    switches.children[index].setAttribute('aria-pressed', String(index === active))
    render(index)
  })
}

function savePosition() {
  panels.forEach((panel, index) => {
    if (panel.parentElement.hidden) { return }
    const view = topView(index)
    view.scroll = panel.querySelector('.reader').scrollTop
    view.table = !!panel.querySelector('details[open]')
  })
}

function follow(index, page, tab) {
  active = index
  const current = topView(index)
  current.trigger = document.activeElement?.dataset.go
  savePosition()
  history.replaceState({ stacks, active, scene: scene.value, index: history.state?.index }, '')
  const target = { page, tab: tab ?? current.tab ?? 0 }
  if ((index === 2 || index === combined) && tab !== undefined) {
    const previous = stacks[index].findLast((item) => item.page === page)
    if (previous) { Object.assign(target, previous, { tab }) }
  }
  stacks[index].push(target)
  history.pushState({ stacks, active, scene: scene.value, index }, '')
  render(index)
  panels[index].querySelector('.reader').focus({ preventScroll: true })
}

function restore(index) {
  render(index)
  const panel = panels[index]
  const trigger = topView(index).trigger
  const target = trigger && panel.querySelector(`[data-go="${trigger}"]`)
  const focus = target || panel.querySelector('.reader')
  focus.focus({ preventScroll: true })
}

function switchTab(index, view, tab) {
  const navigation = index === combined ? combinedTabs : tabs
  const destination = navigation.findIndex(([page]) => page === tab)
  const stack = stacks[index]
  let page = tab
  if (index === combined && destination === 2 && view.page.startsWith('scale/')) {
    page = 'radar/' + view.page.split('/')[1]
  } else if (destination === 2) {
    page = stack.findLast((item) => /^(radar|triads)\//.test(item.page))?.page ?? tab
  } else if (index === combined && destination !== view.tab) {
    // Возвращаем к открытой главе. Повторное касание ведёт к началу раздела.
    if (destination === 1) {
      page = stack.findLast((item) => item.page.startsWith('story/') || item.page === 'stories')?.page ?? tab
    } else if (destination === 3) {
      page = stack.findLast((item) => item.page.startsWith('guide/'))?.page ?? tab
    }
  }
  if (view.page !== page) { follow(index, page, destination) }
}

function changeChart(index, mode, code) {
  savePosition()
  const modeSwitch = topView(index).page.split('/')[0] !== mode
  topView(index).page = mode + '/' + code
  render(index)
  const target = modeSwitch ? `[data-chart="${mode}"]` : 'select'
  panels[index].querySelector(target).focus({ preventScroll: true })
}

panels.forEach((panel, index) => {
  panel.addEventListener('change', (event) => {
    if (event.target.matches('select')) { changeChart(index, topView(index).page.split('/')[0], event.target.value) }
  })
  panel.addEventListener('click', (event) => {
    const control = event.target.closest('button, [data-axis]')
    if (!control) { return }
    const view = topView(index)
    const { go, action, chapter, axis, chart, tab } = control.dataset
    if (action === 'back') {
      if (history.state?.index === index) {
        history.back()
        return
      }
      stacks[index].pop()
      restore(index)
    } else if (go) {
      let destination
      if (go.startsWith('guide/')) { destination = 3 }
      if (go.startsWith('radar/')) { destination = 2 }
      if (index === combined && go.startsWith('story/')) { destination = 1 }
      follow(index, go, destination)
    } else if (tab) {
      switchTab(index, view, tab)
    } else if (axis) {
      changeChart(index, view.page.split('/')[0], axis)
    } else if (chart) {
      const code = view.page.split('/')[1]
      changeChart(index, chart, chart === 'triads' && !triads.includes(code) ? 'HUM' : code)
    } else if (action === 'expand') {
      const first = panel.querySelector('.traits').getBoundingClientRect().top
      view.expanded = !view.expanded
      savePosition()
      render(index)
      const reader = panel.querySelector('.reader')
      const traits = panel.querySelector('.traits')
      reader.scrollTop += traits.getBoundingClientRect().top - first
      const focus = view.expanded ? traits.querySelectorAll('.trait')[3] : traits.querySelector('[data-action]')
      focus.focus({ preventScroll: true })
      focus.scrollIntoView({ block: view.expanded ? 'center' : 'nearest' })
    } else if (chapter !== undefined) {
      view.chapter = Number(chapter) === (view.chapter ?? 0) ? -1 : Number(chapter)
      render(index)
      const target = panel.querySelector(`.section-title[data-chapter="${chapter}"]`)
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
  })
})

switches.addEventListener('click', (event) => {
  if (!event.target.matches('button')) { return }
  savePosition()
  active = Number(event.target.dataset.index)
  display()
})
scene.addEventListener('change', () => {
  stacks.forEach((stack, i) => {
    stacks[i] = [{ page: scene.value }]
  })
  display()
  history.replaceState({ stacks, active, scene: scene.value }, '')
})
compact.addEventListener('change', () => {
  savePosition()
  display()
})
window.addEventListener('popstate', (event) => {
  if (!event.state) { return }
  const state = event.state
  stacks.splice(0, stacks.length, ...state.stacks)
  active = state.active
  scene.value = state.scene
  display()
  restore(active)
})
scene.value = start
display()
history.replaceState({ stacks, active, scene: start }, '')
