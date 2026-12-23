import { lstatSync, readdirSync } from 'node:fs'
import { check, inspect, read, skills } from './check-skill-common.mjs'

const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const text = (value) => typeof value === 'string' && value.trim().length > 0
const strings = (value) => Array.isArray(value) && value.every(text)

function run(value) {
  if (!object(value) || !strings(value.args) || !value.args.length) { return false }
  if ('repeat' in value && (!Number.isSafeInteger(value.repeat) || value.repeat < 1)) { return false }
  if (!('expected_passed' in value)) { return true }
  return object(value.expected_passed)
    && Object.values(value.expected_passed).every((n) => Number.isSafeInteger(n) && n >= 0)
}

function verification(value) {
  if (text(value)) { return true }
  if (!object(value) || !Object.keys(value).length) { return false }
  return ['covers', 'not_covered', 'command'].every((key) => !(key in value) || strings(value[key]))
    && ['cwd', 'mode', 'evidence'].every((key) => !(key in value) || text(value[key]))
}

// files содержит пути от корня репозитория. Скобки в маршрутах Next.js буквальные.
// Объекты fixture и команды проверок — данные, не инструкции для запуска.
function verifyFile(raw, modules, issue) {
  const path = raw.replaceAll('\\', '/').replace(/^\.\//, '')
  if (!path || path.startsWith('/') || path.includes(':') || path.includes('\0') || path.split('/').includes('..')) {
    issue('недопустимый путь')
    return
  }
  const state = inspect(path)
  if (state === 'missing') {
    const module = modules.find((dir) => path.startsWith(dir + '/'))
    if (module && (inspect(module) === 'missing' || (lstatSync(module).isDirectory() && !readdirSync(module).length))) {
      console.log('Неполное покрытие, отсутствует подмодуль:', path)
      return
    }
  }
  if (state !== 'ok' || !lstatSync(path).isFile()) { issue('недоступен файл ' + path) }
}

function validate(data, name, modules, issue) {
  if (!object(data)) { return issue('ожидался объект') }
  if (data.skill_name !== name) { issue('skill_name') }
  if (!Array.isArray(data.evals) || !data.evals.length) { return issue('нужен непустой массив evals') }
  const ids = new Set()
  for (const [index, item] of data.evals.entries()) {
    const report = (field) => issue('evals[' + index + '].' + field)
    if (!object(item)) {
      issue('evals[' + index + '] должен быть объектом')
      continue
    }
    if (!Number.isSafeInteger(item.id) || item.id < 1) { report('id') }
    else if (ids.has(item.id)) { report('id повтор ' + item.id) }
    else { ids.add(item.id) }
    for (const key of ['prompt', 'expected_output']) {
      if (!text(item[key])) { report(key) }
    }
    for (
      const [key, valid] of Object.entries({
        name: text,
        result: text,
        expectations: strings,
        fixture: object,
        run,
        verification,
      })
    ) {
      if (key in item && !valid(item[key])) { report(key) }
    }
    if ('files' in item) {
      if (!strings(item.files)) { report('files') }
      else {
        for (const [i, path] of item.files.entries()) {
          verifyFile(path, modules, (error) => report('files[' + i + '] ' + error))
        }
      }
    }
  }
}

check(() => {
  const modules = inspect('.gitmodules') === 'missing'
    ? []
    : [...read('.gitmodules').matchAll(/^\s*path\s*=\s*(.+)$/gm)].map((m) => m[1].trim().replace(/^"|"$/g, ''))
  let errors = 0, sets = 0, cases = 0
  for (const { name, folder } of skills()) {
    const path = folder + '/evals/evals.json'
    if (inspect(path) === 'missing') { continue }
    sets++
    const issue = (message) => {
      errors++
      console.log(path, message)
    }
    const source = read(path)
    let data
    try {
      data = JSON.parse(source)
    } catch {
      issue('ошибка JSON')
      continue
    }
    if (Array.isArray(data?.evals)) { cases += data.evals.length }
    validate(data, name, modules, issue)
  }
  console.log(`Наборов: ${sets}, сценариев: ${cases}, ошибок: ${errors}`)
  return errors
})
