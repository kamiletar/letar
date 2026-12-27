#!/usr/bin/env node
// SessionStart. Не копируем сообщения, команды или содержимое журнала в контекст хука.
const { readFileSync } = require('node:fs')

async function start() {
  const data = JSON.parse(readFileSync(0, 'utf8'))
  const { startJournal, currentSession } = await import('../../scripts/session-journal.mjs')
  const id = data.session_id || currentSession()
  startJournal(id)
  process.stdout.write(
    'Журнал сессии ' + id
      + '. После проверки времени при работе выполни из корня bun scripts/session-journal.mjs start. '
      + 'Веди записи и точки рефакторинга по .agents/skills/end-session/references/journal.md.\n',
  )
}

start().catch(() => {
  process.stdout.write('Журнал не открыт. Проверь ID чата и выполни bun scripts/session-journal.mjs start.\n')
})
