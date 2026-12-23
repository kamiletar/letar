import { expect, test } from 'bun:test'
import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// Вся проверка идёт в памяти. Ни сеть, ни дочерние процессы недоступны хуку.
function simulate(name, command, connected = false) {
  const source = readFileSync(new URL(`../.claude/hooks/${name}.js`, import.meta.url), 'utf8')
  const stdin = new EventEmitter()
  stdin.setEncoding = () => {}
  const calls = []
  const messages = []
  const socket = new EventEmitter()
  socket.setTimeout = () => {}
  socket.destroy = () => {}
  let code
  runInNewContext(source, {
    require(id) {
      if (id !== 'node:net') { throw Error(`Неожиданный модуль ${id}`) }
      return {
        createConnection(options) {
          calls.push(options)
          return socket
        },
      }
    },
    console: { log: (s) => messages.push(s), error: (s) => messages.push(s) },
    process: {
      stdin,
      exit: (status) => {
        code ??= status
      },
    },
  })
  stdin.emit('data', JSON.stringify({ tool_input: { command } }))
  stdin.emit('end')
  if (calls.length) { socket.emit(connected ? 'connect' : 'error') }
  return { calls, messages, code: code ?? 0 }
}

test('занятый порт E2E даёт предупреждение без остановки процесса', () => {
  const result = simulate('kill-e2e-port', 'nx e2e mandala-e2e', true)
  expect(result.calls).toEqual([{ host: '127.0.0.1', port: 3004 }])
  expect(result.code).toBe(0)
  expect(JSON.parse(result.messages[0]).hookSpecificOutput.additionalContext).toContain('3004')
})

test('свободный порт, неизвестный проект и обычная команда не требуют вмешательства', () => {
  expect(simulate('kill-e2e-port', 'nx e2e mandala-e2e').messages).toEqual([])
  for (const command of ['nx e2e unknown-e2e', 'nx lint mandala', 'echo nx e2e mandala-e2e']) {
    expect(simulate('kill-e2e-port', command, true).calls).toEqual([])
  }
})

test('проверка формата блокирует Prettier и запуск без границ проекта', () => {
  expect(simulate('validate-bash', 'nx format').code).toBe(2)
  expect(simulate('validate-bash', 'nx run-many -t format').code).toBe(2)
  expect(simulate('validate-bash', 'nx run-many -t format --projects=mandala').code).toBe(0)
})
