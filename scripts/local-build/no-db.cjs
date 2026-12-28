// Только для изолированного этапа компиляции. pg может скрыть ошибку под fallback страницы.
const { appendFileSync } = require('node:fs')
const { Socket } = require('node:net')
const { join } = require('node:path')
const connect = Socket.prototype.connect
Socket.prototype.connect = function(...args) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0]
  const port = typeof first === 'object' ? first?.port : first
  const host = typeof first === 'object' ? first?.host : args[1]
  if (Number(port) === 1 && host === '127.0.0.1') {
    appendFileSync(join(__dirname, 'db-attempt'), new Error('Попытка подключения к БД 127.0.0.1:1').stack + '\n')
  }
  return connect.apply(this, args)
}
