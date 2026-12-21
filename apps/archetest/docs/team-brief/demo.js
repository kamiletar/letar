const { buildBrief, choices, example, people } = globalThis.teamBrief
const byId = (id) => document.getElementById(id)
const dialog = document.querySelector('dialog')
const person = byId('person')
let team = example()
let ru = true
let night = false
const t = (russian, english) => ru ? russian : english

function roster() {
  return {
    ira: [
      t('Ира · дизайнер', 'Ira · Designer'),
      t(
        'Покажите эскиз и отметьте, какую деталь стоит проверить.',
        'Share the sketch and point out a detail to check.',
      ),
    ],
    mia: [
      t('Мия · редактор', 'Mia · Editor'),
      t(
        'Сверьте текст с эскизом. Если нужен ещё день, предупредите заранее.',
        'Check the copy against the sketch. Give advance notice if you need another day.',
      ),
    ],
    lev: [
      t('Лев · руководитель', 'Lev · Manager'),
      t(
        'Уточните, кто примет макет и как сообщить о задержке.',
        'Check who will take the layout and how to flag a delay.',
      ),
    ],
  }
}

function topics() {
  return {
    meeting: {
      title: t('Обсуждение макета', 'Layout review'),
      labels: {
        am: t('Созвон утром', 'Morning call'),
        late: t('Созвон вечером', 'Evening call'),
        doc: t('В документе', 'In the document'),
      },
      question: t(
        'Когда удобно поговорить или лучше обсудить письменно?',
        'When could we talk, or would written comments work better?',
      ),
      trial: t(
        'Можно ли обойтись без созвона? Уточните, где и к какому часу собрать замечания.',
        'Could we skip the call? Ask where and when to collect comments.',
      ),
    },
    focus: {
      title: t('Время без прерываний', 'Quiet hours'),
      labels: {
        am: t('Утро, 09:00–12:00', 'Morning, 09:00–12:00'),
        late: t('Вечер, 16:00–17:00', 'Evening, 16:00–17:00'),
      },
      question: t(
        'Какие часы оставить без встреч и сообщений?',
        'Which hours should we keep clear of meetings and messages?',
      ),
      trial: t(
        'Попробуйте оставить оба интервала без встреч. Несрочные вопросы запишите и задайте позже.',
        'Try keeping both periods free of meetings. Save routine questions for later.',
      ),
    },
    urgent: {
      title: t('Если работа встала', 'When work stops'),
      labels: { duty: t('Чат с дежурным', 'On-call chat'), call: t('Звонок дежурному', 'Call the on-call lead') },
      question: t(
        'Как связаться с дежурным, если дальше работать нельзя?',
        'How can we reach the person on duty if work is blocked?',
      ),
      trial: t(
        'Предложите дежурному проверить оба канала на учебном примере и выбрать один.',
        'Ask the person on duty to test both channels in a drill and pick one.',
      ),
    },
    feedback: {
      title: t('Обратная связь', 'Feedback'),
      labels: { doc: t('В документе', 'In the document'), private: t('С глазу на глаз', 'In private') },
      question: t('Где обсудить правки к эскизу?', 'Where should we discuss changes to the sketch?'),
      trial: t(
        'Спросите автора, как обсудить одну правку. Публикуйте замечание только с его согласия.',
        'Ask the author how to discuss one change. Only post it with their permission.',
      ),
    },
    handoff: {
      title: t('Передача работы', 'Handoff'),
      labels: { task: t('Карточка задачи', 'Task card'), folder: t('Общая папка', 'Shared folder') },
      question: t(
        'Где оставить готовый макет и кто подтвердит получение?',
        'Where should the final layout go, and who will confirm receipt?',
      ),
      trial: t(
        'Попробуйте дать в задаче ссылку на папку. Попросите следующего участника подтвердить, что файл открылся.',
        'Try linking the folder in the task. Ask the next person to confirm the file opens.',
      ),
    },
    reply: {
      title: t('Срок ответа', 'Check-in time'),
      labels: { 15: t('До 15:00', 'By 15:00'), 17: t('До 17:00', 'By 17:00') },
      question: t('К какому часу каждый сможет сообщить, как идут дела?', 'By what time can everyone give an update?'),
      trial: t(
        'Спросите, удобно ли до 15:00 подтвердить получение, а до 17:00 дать ответ.',
        'Ask if everyone can acknowledge receipt by 15:00 and reply by 17:00.',
      ),
    },
  }
}

function matched(topic, value) {
  const time = value === 'am' ? '09:00–12:00' : '16:00–17:00'
  switch (topic) {
    case 'meeting':
      return value === 'doc'
        ? t('Обсудите макет в документе без созвона.', 'Review the layout in the document without a call.')
        : t(`Выберите время для короткого звонка в промежутке ${time}.`, `Pick a time for a short call within ${time}.`)
    case 'focus':
      return t(
        `Оставьте ${time} без встреч и обычных сообщений.`,
        `Keep ${time} clear of meetings and routine messages.`,
      )
    case 'urgent':
      return value === 'duty'
        ? t(
          'Напишите дежурному в чат, что мешает продолжить.',
          'Message the person on duty in chat and describe the blocker.',
        )
        : t('Позвоните дежурному и назовите препятствие.', 'Call the person on duty and describe the blocker.')
    case 'feedback':
      return value === 'doc'
        ? t(
          'Отметьте в документе удачную деталь и предложите одну правку.',
          'Highlight a detail that works in the document and suggest one edit.',
        )
        : t('Обсудите одну правку с автором наедине.', 'Discuss one edit privately with the author.')
    case 'handoff':
      return value === 'task'
        ? t(
          'Прикрепите макет к задаче. Подтвердите получение в той же карточке.',
          'Attach the layout to the task. Confirm receipt on the same card.',
        )
        : t(
          'Положите макет в общую папку и попросите подтвердить получение.',
          'Save the layout in the shared folder and ask for confirmation.',
        )
    case 'reply':
      return t(
        `До ${value}:00 дайте знать, как идут дела, даже если макет ещё в работе.`,
        `Check in by ${value}:00 even if the layout is still in progress.`,
      )
  }
}

function recommendation(topic, row, copy) {
  if (row.status === 'match') { return matched(topic, row.values[0]) }
  if (row.status === 'missing') { return copy.question }
  if (row.commentsBy) {
    return t(
      `Попробуйте обойтись без звонка. Оставьте замечания в документе до ${row.commentsBy}:00.`,
      `Try skipping the call. Leave comments in the document by ${row.commentsBy}:00.`,
    )
  }
  return copy.trial
}

function reason(row, copy) {
  const parts = []
  if (row.values.length) {
    const values = row.values.map((value) => copy.labels[value]).join(' · ')
    parts.push(t('Открытые варианты', 'Shared options') + ' — ' + values + '.')
  }
  if (row.overlap) { parts.push(t('Звонок пересекается с тихими часами.', 'A call overlaps quiet hours.')) }
  if (row.commentsBy) {
    parts.push(t('Формат замечаний и срок ответа совпали.', 'The feedback format and check-in time match.'))
  }
  if (row.incomplete) {
    parts.push(t('Для общего правила не хватает данных.', 'We need more information to set a shared rule.'))
  }
  return parts.join(' ')
}

function element(tag, className, text) {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

function renderRules() {
  const rows = buildBrief(team)
  const statuses = {
    match: t('Совпадение', 'Match'),
    conflict: t('Расхождение', 'Different needs'),
    missing: t('Мало данных', 'Not enough information'),
  }
  const articles = Object.entries(topics()).map(([topic, copy]) => {
    const row = rows[topic]
    const article = document.createElement('article')
    article.id = topic
    const heading = document.createElement('div')
    heading.append(element('h3', '', copy.title), element('span', 'status hz-note', statuses[row.status]))
    const content = document.createElement('div')
    content.append(
      element('p', 'hz-lead', recommendation(topic, row, copy)),
      element('p', 'hz-note', reason(row, copy)),
    )
    article.append(heading, content)
    return article
  })
  byId('rules').replaceChildren(...articles)
}

function renderViewer() {
  byId('notice').textContent = ''
  byId('step').textContent = roster()[person.value][1]
}

function render() {
  const lang = ru ? 'ru' : 'en'
  const theme = night ? 'night' : 'paper'
  document.documentElement.lang = lang
  document.body.dataset.horizon = theme
  byId('brand').src = `../../src/theme/horizon/identity/logo-${lang}-${theme}.svg`
  byId('brand').alt = t('Архетест', 'Archetest')
  byId('theme').textContent = night ? t('Светлая тема', 'Light mode') : t('Тёмная тема', 'Dark mode')
  byId('language').textContent = t('English', 'Русский')
  byId('language').lang = t('en', 'ru')
  byId('demo').textContent = t('Пример · вымышленная команда', 'Demo · fictional team')
  byId('title').textContent = t(
    'Как обсудить афишу и не сбить друг друга с мысли?',
    'How can we review a poster without breaking focus?',
  )
  document.title = byId('title').textContent
  byId('scene').textContent = t(
    'Эскиз готов. Сегодня нужно сверить смету, проверить текст и передать макет в печать. Время у всех местное.',
    'The sketch is ready. Today we need to check the budget, proofread the copy and send the layout to print. All times are local.',
  )
  byId('viewer').textContent = t('Посмотреть от лица', 'View as')
  const viewer = person.value
  person.replaceChildren(...people.map((id) => new Option(roster()[id][0], id)))
  person.value = viewer || people[0]
  byId('edit').textContent = t('Изменить мой вклад', 'Edit my contribution')
  byId('reset').textContent = t('Сбросить пример', 'Reset demo')
  byId('draft').textContent = t('Проект договорённостей', 'Draft agreements')
  byId('review').textContent = t(
    'Памятка одинакова для всех. Пробуйте вариант только после явного согласия троих. После первого макета спросите каждого, что оставить и что изменить. Молчание не означает согласия.',
    'Everyone sees the same draft. Try an option only when all three explicitly agree. After the first layout, ask each person what to keep or change. Silence is not consent.',
  )
  renderViewer()
  renderRules()
}

byId('edit').onclick = () => {
  byId('author').textContent = roster()[person.value][0]
  byId('sharing').textContent = t(
    'Выберите, чем поделиться с командой. Можно пропустить любой пункт или отозвать всё. Изменения живут до перезагрузки страницы.',
    'Choose what to share with the team. Skip any item or withdraw everything. Changes last until you reload the page.',
  )
  const fields = Object.entries(topics()).map(([topic, copy]) => {
    const label = element('label', '', copy.title)
    const select = document.createElement('select')
    select.name = topic
    select.className = 'hz-field'
    select.add(new Option(t('Не делиться', 'Do not share'), ''))
    for (const option of choices[topic]) { select.add(new Option(copy.labels[option], option)) }
    select.value = globalThis.teamBrief.readShared(team, person.value, topic) ?? ''
    label.append(select)
    return label
  })
  byId('editor').replaceChildren(...fields)
  byId('save').textContent = t('Открыть выбранное', 'Share selected')
  byId('cancel').textContent = t('Отмена', 'Cancel')
  byId('withdraw').textContent = t('Отозвать всё', 'Withdraw all')
  dialog.showModal()
}

function update(fields) {
  if (fields.length) { team[person.value] = { ...Object.fromEntries(fields), shared: true } }
  else { delete team[person.value] }
  closeEditor()
  renderRules()
  byId('notice').textContent = fields.length
    ? t('Памятка обновлена.', 'Draft updated.')
    : t('Ваш вклад отозван.', 'Your contribution was withdrawn.')
}

function closeEditor() {
  dialog.close()
  byId('editor').replaceChildren()
  byId('author').textContent = ''
}
dialog.oncancel = closeEditor
dialog.querySelector('form').onsubmit = (event) => {
  event.preventDefault()
  update([...new FormData(event.currentTarget)].filter(([, value]) => value))
}
byId('withdraw').onclick = () => update([])
byId('cancel').onclick = closeEditor
person.onchange = renderViewer
byId('reset').onclick = () => {
  team = example()
  renderRules()
  byId('notice').textContent = t('Пример восстановлен.', 'Demo restored.')
}
byId('theme').onclick = () => {
  night = !night
  render()
}
byId('language').onclick = () => {
  ru = !ru
  render()
}
render()
