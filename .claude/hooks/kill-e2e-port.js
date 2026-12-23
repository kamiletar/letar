#!/usr/bin/env node
// Имя файла сохранено для установленных хуков. Перед E2E только предупреждаем о слушателе.
// Карта отражает локальные порты по умолчанию. BASE_URL может указывать на другой сервер.
const { createConnection } = require('node:net')
const ports = new Map([
  ['driving-school', 3003],
  ['dashboard', 3002],
  ['mandala', 3004],
  ['kami', 3005],
])

let input = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  input += chunk
})
process.stdin.on('end', () => {
  try {
    const command = JSON.parse(input).tool_input?.command
    if (typeof command !== 'string') { return }
    const match = command.match(/(?:^|&&|\|\||;|\n)\s*nx\s+e2e\s+([\w-]+)(?=\s|$|[;&|])/i)
    if (!match) { return }
    const port = ports.get(match[1].replace(/-e2e$/, ''))
    if (!port) { return }

    const socket = createConnection({ host: '127.0.0.1', port })
    socket.setTimeout(500)
    socket.once('timeout', () => socket.destroy())
    socket.once('error', () => socket.destroy())
    socket.once('connect', () => {
      socket.destroy()
      console.log(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          additionalContext:
            `На 127.0.0.1:${port} уже есть слушатель. Сверь адрес E2E, проект и владельца процесса. Не останавливай чужой сервер.`,
        },
      }))
    })
  } catch {
    // Сбой необязательной диагностики не мешает запуску тестов.
  }
})
