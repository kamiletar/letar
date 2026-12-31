'use strict'
// Все данные существуют только в памяти открытой страницы.
const main = document.querySelector('main')
const dialog = document.querySelector('dialog')
const header = document.querySelector('header')
const light = matchMedia('(prefers-color-scheme: light)')
let en = false, theme = 'auto', contrast = false
try {
  theme = localStorage.getItem('at276-theme') || theme
} catch {
  // Если браузер запретил доступ к хранилищу, оставляем системную тему.
}
const t = (ru, eng) => en ? eng : ru
const b = (id, label, cls = '', checked, disabled = false) =>
  `<button type="button" data-go="${id}" class="${cls}" ${checked === undefined ? '' : `aria-pressed="${checked}"`} ${
    disabled ? 'disabled' : ''
  }>${label}</button>`
const row = (...items) => `<div class="row">${items.join('')}</div>`
const title = (s) => `<h2>${s}</h2>`
const note = (s) => `<p class="note">${s}</p>`
const names = () => [t('Алексей', 'Alex'), t('Мира', 'Mira')]
const labels = () => [
  t('Краткий портрет', 'Short portrait'),
  t('Ситуации', 'Situations'),
  t('Графики', 'Charts'),
  t('Шкалы', 'Scores'),
  t('Практики', 'Practices'),
]
const times =
  () => [t('24 часа', '24 hours'), t('7 дней', '7 days'), t('30 дней', '30 days'), t('Бессрочно', 'No expiry')]
const narrow = matchMedia('(max-width: 800px)')
let screen = 'home', source = 'portion', auth = false, selected = 0, rev = 0, advance = 0
let draft, entries = [], group = 'who'
const now = () => Date.now() + advance
function newDraft() {
  draft = { source, rev, kind: '', people: [], parts: [0], term: 0, live: false }
  group = 'who'
}
const available = () => source === 'sparse' ? [0] : [0, 1, 2, 3, 4]
const valid = () => draft.kind === 'link' || draft.people.length > 0
const duration = (x) => [1, 7, 30, 0][x.term] * 86400000
const expiry = (x) => duration(x) ? (x.start || now()) + duration(x) : Infinity
const active = (x) => !x.revoked && expiry(x) > now()
function date(x) {
  return expiry(x) === Infinity
    ? t('До отзыва', 'Until revoked')
    : t('До ', 'Until ')
      + new Date(expiry(x)).toLocaleString(en ? 'en-GB' : 'ru-RU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short',
      })
}
const target = (x) =>
  x.kind === 'link'
    ? t('Любой по ссылке', 'Anyone with the link')
    : x.people.map((i) => names()[i]).join(', ') || t('Выберите получателя', 'Choose a recipient')
const partNames = (x) => x.parts.map((i) => labels()[i]).join(' · ') || t('Нет разделов', 'No sections')
function data(x) {
  const profile = x.source === 'profile'
  const sparse = x.source === 'sparse'
  const changed = profile && (x.live ? rev : x.rev) > 0
  const day = changed ? 14 : 12
  return {
    name: profile ? t('Накопленный профиль', 'Cumulative profile') : t('Порция', 'Test block'),
    coverage: t(
      `${day} мая 2026 · ${sparse ? '3 из 50' : profile ? (changed ? '134 из 150' : '92 из 100') : '42 из 50'} ответов`,
      `${day} May 2026 · ${
        sparse ? '3 of 50' : profile ? (changed ? '134 of 150' : '92 of 100') : '42 of 50'
      } answered`,
    ),
    values: profile ? [changed ? 68 : 80, 55, 0] : [74, 0, null],
    sparse,
  }
}
function report(x) {
  const d = data(x)
  const axes = [t('Самостоятельность', 'Independence'), t('Открытость', 'Openness'), t('Спонтанность', 'Spontaneity')]
  const scores = (graph) =>
    d.values.map((n, i) =>
      `<div class="spread"><span>${axes[i]}</span><strong>${
        n === null ? t('Нет данных', 'No data') : n + '%'
      }</strong></div>${graph && n !== null ? `<meter aria-label="${axes[i]}" max="100" value="${n}"></meter>` : ''}`
    ).join('')
  const blocks = [
    `<p class="lead">${
      d.sparse
        ? t('Пока мало ответов, чтобы описать устойчивую черту.', 'Too few answers to describe a stable trait.')
        : d.values[0] === 68
        ? t('Вы чаще сверяете свои идеи с другими.', 'You check your ideas with others more often.')
        : t(
          'Вам проще сначала обдумать решение самостоятельно.',
          'You find it easier to think things through on your own first.',
        )
    }</p>`,
    `<p>${
      t(
        'На встрече вам может понадобиться пауза. Собеседник может принять молчание за несогласие.',
        'In a meeting, you may need a pause. Silence can be mistaken for disagreement.',
      )
    }</p>`,
    scores(true),
    scores(false),
    `<p>${
      t(
        'Попробуйте обозначить время ответа. Можно сказать «Дайте мне десять минут, и я вернусь с предложением».',
        'Set a time to reply. Try saying “Give me ten minutes and I’ll come back with a suggestion.”',
      )
    }</p>`,
  ]
  return `<article><p class="eyebrow">${t('Архетест · Пример', 'Archetest · Example')}</p>${
    title(d.name)
  }<p>${d.coverage}</p><small>${x.live ? t('С обновлениями', 'Updates on') : t('Снимок', 'Snapshot')} · ${
    t('Выводы предварительные', 'Preliminary interpretation')
  }</small>${
    x.parts.map((i) => `<section data-field="${i}"><h3>${labels()[i]}</h3>${blocks[i]}</section>`).join('')
  }</article>`
}
const login = () => b('signin', t('Войти', 'Sign in'), 'primary')
const publicItems = () =>
  ['Тест', 'Инструкция ко мне', 'Пример', 'Методика', 'Для специалистов', 'Зачем входить?'].slice(0, auth ? 5 : 6).map((
    s,
    i,
  ) => b('info' + i, t(s, ['Test', 'My guide', 'Example', 'Method', 'For specialists', 'Why sign in?'][i]), 'plain'))
    .join('')
function applyTheme() {
  document.documentElement.classList.toggle('light', theme === 'light' || (theme === 'auto' && light.matches))
  document.documentElement.dataset.contrast = contrast ? 'high' : ''
}
light.addEventListener('change', applyTheme)
function layout() {
  applyTheme()
  document.documentElement.lang = en ? 'en' : 'ru'
  const brand = t('Архетест', 'Archetest')
  header.innerHTML = `<div class="bar"><button data-go="menu" aria-label="${
    t('Меню сайта', 'Site menu')
  }"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 5h16M2 10h16M2 15h16"/></svg></button><button class="hz-brand" data-go="home" aria-label="${brand}"><img alt="" src="../../src/theme/horizon/identity/mark-${
    document.documentElement.classList.contains('light') ? 'paper' : 'night'
  }.svg"><span>${brand}</span></button><nav>${publicItems()}</nav>${
    auth ? b('account', t('Аккаунт ▾', 'Account ▾')) : login()
  }</div>`
}
const rail = () =>
  `<div class="rail">${t('Макет · Вымышленные данные · Без отправки', 'Prototype · Fictional data · No sending')}</div>`
function home() {
  const d = data({ source, rev })
  return '<div class="samples">'
    + row(
      ...['portion', 'profile', 'sparse'].map((s, i) =>
        b(s, [t('Порция', 'Block'), t('Профиль', 'Profile'), t('Мало данных', 'Sparse data')][i], '', source === s)
      ),
    )
    + `</div><div class="hero"><div><p class="eyebrow">${d.name}</p><h1>${
      source === 'profile' ? t('Мой профиль', 'My profile') : t('Ваш результат', 'Your result')
    }</h1><p>${d.coverage}</p><p class="lead">${
      d.sparse
        ? t('Это первые наблюдения. Для выводов пока мало данных.', 'These early observations are tentative.')
        : t('Выберите, что увидят другие.', 'Choose what others will see.')
    }</p>${row(b('share', t('Поделиться результатами', 'Share results'), 'primary'))}</div></div>`
    + `<div class="spread"><h2>${t('В этом отчёте', 'In this report')}</h2>${
      auth ? b('manage', t('Мои публикации', 'My shares')) : ''
    }</div>`
    + report({ source, rev, parts: available() })
}
function audience() {
  const link = draft.kind === 'link'
  const personal = draft.kind === 'contacts'
  return `<div class="stack">${
    b('link', t('По ссылке', 'By link') + `<small>${t('Без входа', 'No sign-in required')}</small>`, '', link)
  }
 ${
    b(
      'contacts',
      t('Выбранным контактам', 'Selected contacts')
        + `<small>${t('Только с их аккаунтом', 'Only with their account')}</small>`,
      '',
      personal,
    )
  }</div>`
    + (link
      ? warning()
      : personal
      ? source === 'sparse'
        ? note(t('Нет контактов в этом примере.', 'No contacts in this example.'))
        : !auth
        ? note(t('Войдите в макет, чтобы выбрать людей.', 'Sign in to the demo to select people.')) + login()
        : `<p class="note">${
          t(
            'Отметьте каждого получателя. Метка «Друг» не даёт доступа.',
            'Select each recipient. A friend label grants no access.',
          )
        }</p>` + row(
          ...names().map((n, i) =>
            b('person' + i, n + (i ? '' : t(' · Друг', ' · Friend')), '', draft.people.includes(i))
          ),
        )
      : '')
}
function warning() {
  return note(
    t('Отчёт откроет любой, кому перешлют ссылку.', 'Anyone who receives the forwarded link can open the report.'),
  )
}
function sections() {
  const p = draft.parts
  const chosen = (key) => p.join() === key
  return `<p>${t('Начать с набора', 'Start with a preset')}</p>`
    + row(
      b('strangers', t('Для незнакомых', 'For strangers'), '', chosen('0')),
      b('friends', t('Для друзей', 'For friends'), '', chosen('0,4'), source === 'sparse'),
    )
    + `<p class="muted">${t('Набор меняет только состав отчёта.', 'Presets only change the content.')}</p>`
    + `<div class="spread">${title(t('Разделы', 'Sections'))}${
      b('clear', t('Снять все', 'Clear'), 'plain')
    }</div><div class="stack">${
      available().map((i) => b('field' + i, (p.includes(i) ? '✓　' : '○　') + labels()[i], '', p.includes(i))).join('')
    }</div>`
    + `<div class="foot">${b('all', t('Открыть всё', 'Select all'), '', p.length === available().length)} <small>${
      t('Полный результат', 'Full report')
    } · ${p.length}/${available().length}</small></div>`
    + (p.some((i) => i === 2 || i === 3) ? note(t('В отчёте будут видны баллы.', 'Scores will be visible.')) : '')
    + (p.length ? '' : note(t('Выберите хотя бы один раздел.', 'Select at least one section.')))
    + `<p class="muted">${
      t(
        'Ответы, аккаунт, личные заметки и частные версии инструкции всегда скрыты.',
        'Answers, account details, notes and private guide versions stay hidden.',
      )
    }</p>`
}
function terms() {
  return row(...times().map((s, i) => b('term' + i, s, '', draft.term === i)))
    + `<p>${date(draft)}</p>`
    + (source === 'profile'
      ? b('live', t('Обновлять выбранные разделы', 'Update selected sections'), '', draft.live)
      : '')
    + `<p class="muted">${
      draft.live
        ? t(
          'Новые ответы изменят этот отчёт. Другие разделы не добавятся.',
          'New answers will change these sections only.',
        )
        : t('Снимок на дату. Новые ответы отчёт не изменят.', 'A snapshot. New answers will not change it.')
    }</p>`
}
function summary(x) {
  return `<p><b>${target(x)}</b></p><p>${partNames(x)}</p><small>${
    x.live ? t('С обновлениями', 'Updates on') : t('Снимок', 'Snapshot')
  } · ${date(x)}</small>`
}
const back = () => b('back', t('← Назад', '← Back'), 'plain')
const print = () => b('print', t('Сохранить в PDF', 'Save PDF'))
const intro = () => `<div class="spread">${back()}<small>${data(draft).name} · ${data(draft).coverage}</small></div>`
// Обе компоновки работают с одним черновиком. Пока нет адресата, на телефоне начинаем с его выбора.
const choosingAudience = () => group === 'who' || !valid()
function edit() {
  const step = choosingAudience() ? 1 : 2
  const labels = [
    t('Кто увидит?', 'Who can see it?'),
    t('Что показать?', 'What to show?'),
    t('Срок и обновления', 'Duration and updates'),
  ]
  const preview = b('preview', t('Предпросмотр', 'Preview'), 'primary', undefined, !valid() || !draft.parts.length)
  const left = narrow.matches
    ? `<div class="steps">${
      [t('Кому', 'Who'), t('Состав и срок', 'Content and duration'), t('Проверка', 'Review')].map((s, i) =>
        i + 1 === step ? `<strong>${i + 1} · ${s}</strong>` : `<span>${i + 1} · ${s}</span>`
      ).join('')
    }</div>`
      + (step === 1
        ? title(labels[0]) + audience()
          + `<div class="foot">${b('next', t('Далее →', 'Continue →'), 'primary', undefined, !valid())}</div>`
        : title(labels[1]) + sections()
          + `<div class="group">${title(labels[2])}${terms()}</div><div class="foot">${preview}</div>`)
    : ['who', 'parts', 'time'].map((id, i) =>
      `<details ${group === id ? 'open' : ''}><summary data-go="${id}">${labels[i]}<br><span>${
        [target(draft), partNames(draft), times()[draft.term]][i]
      }</span></summary>${[audience, sections, terms][i]()}</details>`
    ).join('')
      + `<div class="pin"><small>${target(draft)} · ${draft.parts.length} ${t('разд.', 'sections')} · ${
        date(draft)
      } · ${draft.live ? t('С обновлениями', 'Updates on') : t('Снимок', 'Snapshot')}</small>${preview}</div>`
  return intro()
    + `<h1>${t('Поделиться результатами', 'Share results')}</h1><div class="grid"><div class="panel">${left}</div>`
    + (narrow.matches
      ? `<aside class="panel sticky"><p class="eyebrow">${t('Пока видно только вам', 'Still private')}</p>${
        summary(draft)
      }</aside>`
      : `<aside class="side"><p class="eyebrow">${t('Черновик отчёта', 'Draft report')}</p>${
        draft.parts.length ? report(draft) : t('Пустой отчёт', 'Empty report')
      }</aside>`)
    + `</div>`
}
function preview() {
  return intro() + `<h1>${t('Предпросмотр', 'Preview')}</h1><div class="grid printable">${report(draft)}
 <aside class="panel sticky"><p class="eyebrow">${
    t('Только для вас · Доступ ещё закрыт', 'Owner only · Still private')
  }</p>${summary(draft)}
 ${
    draft.kind === 'link'
      ? warning()
      : note(t('Только указанные люди после входа.', 'Only the named people after sign-in.'))
  }
 ${
    draft.live
      ? note(
        t('Будущие изменения выбранных разделов станут видны.', 'Future changes to these sections will be visible.'),
      )
      : ''
  }
 ${
    auth
      ? b(
        'issue',
        draft.kind === 'link'
          ? t('Создать демоссылку', 'Create demo link')
          : t('Открыть в макете', 'Grant demo access'),
        'primary',
      )
      : note(
        t('Войдите, чтобы продолжить. После входа проверьте отчёт ещё раз.', 'Sign in to continue, then review again.'),
      ) + login()
  }
 <div class="foot">${row(b('back', t('Изменить', 'Edit')), print())}<small>${
    t('Скачанный PDF останется у получателя даже после отзыва.', 'Downloaded PDFs remain after revocation.')
  }</small></div></aside></div>`
}
function manage() {
  return `<div class="spread"><h1>${t('Мои публикации', 'My shares')}</h1>${
    b('home', t('К результату', 'Back to result'))
  }</div>`
    + note(
      t(
        'Только имитация. Демоссылки не открываются в сети. Посмотрите отчёт здесь. Перезагрузка сбросит выдачи.',
        'Simulation only. Demo links do not work online. View the report here. Reloading clears shares.',
      ),
    )
    + row(
      b('advance', t('Прошло 24 часа →', 'Advance 24 hours →')),
      b(
        'update',
        rev ? t('Профиль обновлён', 'Profile updated') : t('Новая порция →', 'New answers →'),
        '',
        undefined,
        !!rev,
      ),
    )
    + `<p role="status" id="notice">${
      advance ? t('Прошло суток в макете', 'Days elapsed in demo') + ' · ' + advance / 86400000 : ''
    }</p>`
    + (entries.length
      ? entries.map((x, i) =>
        `<div class="panel"><p class="eyebrow">${data(x).name} · ${data(x).coverage}</p>${summary(x)}
 <div class="foot">${
          active(x)
            ? (x.kind === 'link' ? `<code>https://demo.invalid/report/${i + 1}</code>` : '')
              + row(
                b('view' + i, t('Глазами получателя', 'Recipient view'), 'primary'),
                x.kind === 'link' ? b('copy', t('Скопировать демоссылку', 'Copy demo link'), 'copy') : '',
                b('revoke' + i, t('Отозвать', 'Revoke'), 'error'),
              )
            : x.revoked
            ? t('Доступ отозван', 'Revoked')
            : t('Срок истёк', 'Expired')
        }</div></div>`
      ).reverse().join('')
      : t('Нет публикаций', 'No shares'))
}
function view() {
  const x = entries[selected]
  return b('manage', t('← Мои публикации', '← My shares'))
    + `<div class="printable">${
      active(x)
        ? report(x)
          + note(t('После отзыва скачанные копии останутся у вас.', 'Downloaded copies remain after revocation.'))
          + print()
        : note(t('Доступ закрыт', 'Access closed'))
    }</div>`
}
function render(keep = false) {
  const focus = document.activeElement?.dataset.go
  layout()
  main.innerHTML = rail() + ({ home, edit, preview, manage, view }[screen]())
  if (keep) { main.querySelector(`[data-go="${focus}"]`)?.focus({ preventScroll: true }) }
  else {
    window.scrollTo(0, 0)
    main.focus({ preventScroll: true })
  }
}
narrow.addEventListener('change', () => {
  if (screen !== 'edit') { return }
  if (narrow.matches && !valid()) { group = 'who' }
  render(true)
  if (!dialog.open && document.activeElement === document.body) { main.focus({ preventScroll: true }) }
})
function pop(label, content, cls = '') {
  dialog.className = cls
  dialog.setAttribute('aria-label', label)
  dialog.innerHTML = `<div class="spread">${title(label)}<button data-go="close" aria-label="${
    t('Закрыть', 'Close')
  }">×</button></div>${content}`
  if (!dialog.open) { dialog.showModal() }
}
function settings() {
  return `<div class="group"><p>${t('Тема', 'Theme')}</p>${
    row(...['light', 'auto', 'dark'].map((id, i) =>
      b(id, t(['Светлая', 'Авто', 'Тёмная'][i], ['Light', 'Auto', 'Dark'][i]), '', theme === id)
    ))
  }</div>`
    + row(
      b('lang', en ? 'Русский' : 'English'),
      b('contrast', t('Высокий контраст', 'High contrast'), '', contrast),
      b('cookie', t('Настройки cookie', 'Cookie settings')),
    )
}
const site = () => pop(t('Меню сайта', 'Site menu'), `<div class="stack">${publicItems()}</div>` + settings(), 'drawer')
function info(i) {
  const what = [
    t('Тест', 'Test'),
    t('Инструкция ко мне', 'My guide'),
    t('Пример', 'Example'),
    t('Методика', 'Method'),
    t('Для специалистов', 'For specialists'),
    t('Зачем входить?', 'Why sign in?'),
  ]
  const copy = [
    t('Вместо вопросов можно посмотреть готовый пример порции.', 'Explore a completed example block.'),
    t(
      'Личные версии и инструкции для собеседника остаются отдельными.',
      'Personal notes and shared guides stay separate.',
    ),
    t('В этом примере всего три ответа и нет контактов.', 'This example has three answers and no contacts.'),
    t(
      'Покрытие показывает, на сколько вопросов получены ответы. Пропуск отличается от нуля.',
      'Coverage shows how many questions were answered. Missing data differs from zero.',
    ),
    t('Кабинет специалиста не входит в этот макет.', 'The professional workspace is outside this prototype.'),
    t(
      'Сохраняйте результаты, следите за изменениями и выбирайте, кому открыть отчёт. Вход сам по себе ничего не публикует.',
      'Save results, track changes and choose who can see your report. Signing in publishes nothing.',
    ),
  ]
  pop(
    what[i],
    `<p>${copy[i]}</p>` + (i === 5
      ? login()
      : i === 0 || i === 2
      ? b(i ? 'sparse' : 'portion', t('Посмотреть пример', 'View example'))
      : b('close', t('Понятно', 'Got it'))),
  )
}
function issue() {
  if (screen !== 'preview' || !auth || !valid() || !draft.parts.length) { return }
  const start = now()
  const recipients = draft.kind === 'link' ? [[]] : draft.people.map((id) => [id])
  for (const people of recipients) { entries.push({ ...draft, people, start }) }
  draft = null
  screen = 'manage'
}
function toggle(list, k) {
  return list.includes(k) ? list.filter((i) => i !== k) : [...list, k].sort()
}
async function copyLink(button) {
  const field = button.closest('.foot').querySelector('code')
  const status = document.getElementById('notice')
  try {
    await navigator.clipboard.writeText(field.textContent)
    status.textContent = t(
      'Демоадрес скопирован. Он не открывает отчёт.',
      'Demo address copied. It does not open a report.',
    )
  } catch {
    window.getSelection().selectAllChildren(field)
    status.textContent = t('Скопируйте выделенный демоадрес вручную.', 'Copy the selected demo address manually.')
  }
  button.after(status)
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-go]')
  if (!button) { return }
  const id = button.dataset.go
  const i = Number(id.match(/\d+$/)?.[0])
  const modal = dialog.open
  const old = screen
  if (button.tagName === 'SUMMARY') {
    e.preventDefault()
    group = group === id ? '' : id
    return render(true)
  }
  if (id === 'menu') { return site() }
  if (id.startsWith('info')) { return info(i) }
  if (id === 'cookie') {
    return pop('Cookie', t('Этот макет не устанавливает cookie.', 'This prototype does not set cookies.'))
  }
  if (id === 'account' && auth) {
    return pop(
      t('Мой аккаунт', 'My account'),
      `<div class="stack">${b('profile', t('Мой профиль', 'My profile'))}${b('list', t('Контакты', 'Contacts'))}${
        b('history', t('История', 'History'))
      }${b('manage', t('Мои публикации', 'My shares'))}${b('exit', t('Выйти из макета', 'Sign out'))}${
        b('settings', t('Все настройки', 'All settings'))
      }</div>`,
      'drawer end',
    )
  }
  if (id === 'list') {
    return pop(
      t('Контакты', 'Contacts'),
      note(source === 'sparse' ? t('Нет контактов', 'No contacts') : names().join(' · '))
        + b('manage', t('Мои публикации', 'My shares')),
    )
  }
  if (id === 'history') { return pop(t('История', 'History'), b('portion', t('Порция от 12 мая', '12 May block'))) }
  if (id === 'settings') {
    return pop(
      t('Все настройки', 'All settings'),
      settings() + `<div class="foot">${b('manage', t('Мои публикации', 'My shares'))}</div>`,
    )
  }
  if (['lang', 'contrast', 'light', 'auto', 'dark'].includes(id)) {
    const account = auth && !dialog.classList.contains('drawer')
    if (id === 'lang') { en = !en }
    else if (id === 'contrast') { contrast = !contrast }
    else {
      theme = id
      try {
        localStorage.setItem('at276-theme', theme)
      } catch {
        // Без хранилища выбранная тема остаётся в памяти до перезагрузки страницы.
      }
    }
    render(true)
    if (account) {
      pop(
        t('Все настройки', 'All settings'),
        settings() + `<div class="foot">${b('manage', t('Мои публикации', 'My shares'))}</div>`,
      )
    } else { site() }
    dialog.querySelector(`[data-go="${id}"]`).focus()
    return
  }
  if (id === 'signin') {
    return pop(
      t('Вход в макет', 'Demo sign-in'),
      `<p>${
        t(
          'Это вымышленный аккаунт. Пароль и личные данные не нужны. После входа вы вернётесь к текущему экрану.',
          'A fictional account. No credentials or personal data required. You will return to this screen.',
        )
      }</p>` + row(b('enter', t('Войти в макет', 'Enter demo'), 'primary'), b('close', t('Отмена', 'Cancel'))),
    )
  }
  if (id.startsWith('revoke')) {
    selected = i
    return pop(
      t('Отозвать доступ?', 'Revoke access?'),
      summary(entries[i])
        + note(t('Другие выдачи и скачанные копии сохранятся.', 'Other grants and downloaded copies will remain.'))
        + row(b('close', t('Отмена', 'Cancel')), b('confirm', t('Отозвать доступ', 'Revoke access'), 'primary')),
    )
  }
  if (id === 'live' && !draft.live) {
    return pop(
      t('Разрешить обновления?', 'Allow updates?'),
      note(
        t(
          'После каждой порции читатель увидит изменения в выбранных разделах до окончания доступа.',
          'After each block, readers will see updates to selected sections until access ends.',
        ),
      ) + row(b('close', t('Отмена', 'Cancel')), b('allow', t('Разрешить', 'Allow'), 'primary')),
    )
  }
  if (modal) { dialog.close() }
  if (id === 'close') { return }
  if (id === 'print') { return window.print() }
  if (id === 'copy') { return copyLink(button) }
  if (id === 'enter') { auth = true }
  if (id === 'exit') {
    auth = false
    screen = 'home'
    entries = []
    draft = null
    rev = advance = 0
    source = 'portion'
  }
  if (id === 'home' || ['portion', 'profile', 'sparse'].includes(id)) {
    screen = 'home'
    if (id !== 'home') { source = id }
  }
  if (id === 'share') {
    newDraft()
    screen = 'edit'
  }
  if ((id === 'link' || id === 'contacts') && draft.kind !== id) {
    draft.kind = id
    draft.people = []
  }
  if (id.startsWith('person') && auth) { draft.people = toggle(draft.people, i) }
  if (id === 'next' && valid()) { group = 'parts' }
  if (id.startsWith('term') || id === 'live' || id === 'allow') { group = 'time' }
  if (id.startsWith('field') || ['friends', 'strangers', 'clear', 'all'].includes(id)) { group = 'parts' }
  if (id === 'back') {
    if (screen === 'preview') { screen = 'edit' }
    else if (narrow.matches && !choosingAudience()) { group = 'who' }
    else { screen = 'home' }
  }
  if (id === 'strangers') { draft.parts = [0] }
  if (id === 'friends') { draft.parts = [0, 4] }
  if (id === 'clear') { draft.parts = [] }
  if (id === 'all') { draft.parts = available() }
  if (id.startsWith('field')) { draft.parts = toggle(draft.parts, i) }
  if (id.startsWith('term')) { draft.term = i }
  if (id === 'live' || id === 'allow') { draft.live = id === 'allow' }
  if (id === 'preview' && valid() && draft.parts.length) { screen = 'preview' }
  if (id === 'issue') { issue() }
  if (id === 'manage' && auth) { screen = 'manage' }
  if (id === 'advance') { advance += 86400000 }
  if (id === 'update') { rev = 1 }
  if (id === 'confirm') { entries[selected].revoked = true }
  if (id.startsWith('view')) {
    selected = i
    screen = 'view'
  }
  render(screen === old && !['next', 'back', 'enter', 'exit', 'confirm'].includes(id) && !modal)
})
// Данные макета не отправляются. Для проверки личного меню используются только локальные состояния.
dialog.addEventListener('keydown', (e) => {
  if (!['ArrowUp', 'ArrowDown'].includes(e.key)) { return }
  const buttons = [...dialog.querySelectorAll('button')]
  const pos = buttons.indexOf(document.activeElement)
  buttons[(pos + buttons.length + (e.key === 'ArrowUp' ? -1 : 1)) % buttons.length].focus()
  e.preventDefault()
})
setInterval(() => {
  if (screen === 'view' && !active(entries[selected]) && document.querySelector('article')) { render() }
  if (
    screen === 'manage' && entries.some((x, i) => !active(x) && document.querySelector(`[data-go="view${i}"]`))
  ) { render(true) }
}, 1000)
render()
