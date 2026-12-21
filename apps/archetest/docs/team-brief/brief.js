// Обычный скрипт работает и при открытии с диска. Тесты используют тот же расчёт.
globalThis.teamBrief = (() => {
  const people = ['ira', 'mia', 'lev']
  const choices = {
    meeting: ['am', 'late', 'doc'],
    focus: ['late', 'am'],
    urgent: ['duty', 'call'],
    feedback: ['doc', 'private'],
    handoff: ['task', 'folder'],
    reply: ['15', '17'],
  }

  function example() {
    const shared = { shared: true, urgent: 'duty', feedback: 'doc', reply: '15' }
    return {
      ira: { ...shared, meeting: 'am', focus: 'late', handoff: 'task' },
      mia: { ...shared, meeting: 'am', focus: 'late' },
      lev: { ...shared, meeting: 'doc', focus: 'am', handoff: 'task' },
    }
  }

  function readShared(open, id, topic) {
    const entry = Object.hasOwn(open, id) && open[id]
    if (!entry || !Object.hasOwn(entry, 'shared') || entry.shared !== true) { return }
    if (Object.hasOwn(entry, topic) && choices[topic].includes(entry[topic])) { return entry[topic] }
  }

  // Вход — только открытые поля. Отзыв удаляет вклад целиком, без записи причины.
  function buildBrief(open) {
    const rows = {}
    for (const [topic, options] of Object.entries(choices)) {
      const answers = people.map((id) => readShared(open, id, topic))
      const values = options.filter((option) => answers.includes(option))
      const incomplete = answers.includes(undefined)
      const status = values.length > 1 ? 'conflict' : incomplete ? 'missing' : 'match'
      rows[topic] = { status, values, incomplete }
    }

    const { meeting, focus, feedback, reply } = rows
    const calls = meeting.values.filter((value) => value !== 'doc')
    meeting.overlap = calls.some((time) => focus.values.includes(time))
    if (meeting.overlap) { meeting.status = 'conflict' }
    if (calls.length && focus.incomplete) {
      meeting.incomplete = true
      if (meeting.status === 'match') { meeting.status = 'missing' }
    }
    if (
      meeting.status === 'conflict' && feedback.status === 'match' && feedback.values[0] === 'doc'
      && reply.status === 'match'
    ) {
      meeting.commentsBy = reply.values[0]
    }
    return rows
  }

  return { example, buildBrief, choices, people, readShared }
})()
