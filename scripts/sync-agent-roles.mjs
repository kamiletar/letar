import { lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { inspect, read } from './check-skill-common.mjs'

const source = '.agents/roles.json'
const marker = 'Создано scripts/sync-agent-roles.mjs из ' + source
const clients = [['.claude/agents', '.md'], ['.codex/agents', '.toml']]
const quote = JSON.stringify

function render(role, ext) {
  const { name, description, model, tools, effort, readOnly } = role
  const skill = '.agents/skills/' + name + '/SKILL.md'
  const limit = readOnly ? ' Только анализ и отчёт. Не меняй файлы проекта и внешние данные.' : ''
  if (ext === '.md') {
    return [
      '---',
      '# ' + marker,
      'name: ' + name,
      'description: ' + quote(description),
      ...(tools ? ['tools: ' + tools.join(', ')] : []),
      'model: ' + model,
      ...(effort ? ['effort: ' + effort] : []),
      'skills:',
      '  - ' + name,
      '---',
      '',
      'Выполни задание по загруженному навыку ' + name + '.' + limit,
      '',
    ].join('\n')
  }
  const instructions = 'Сначала прочитай ' + skill
    + ' от корня проекта и следуй этому навыку. Относительные ссылки разрешай от каталога навыка.' + limit
  return [
    '# ' + marker,
    'name = ' + quote(name),
    'description = ' + quote(description),
    'developer_instructions = ' + quote(instructions),
    '',
  ].join('\n')
}

function validate(role, names) {
  const { name, description, model, tools, effort, readOnly } = role
  if (typeof name !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || names.has(name)) {
    throw new Error('Неверное или повторное имя роли')
  }
  names.add(name)
  const fields = ['name', 'description', 'model', 'tools', 'effort', 'readOnly']
  if (
    Object.keys(role).some((key) => !fields.includes(key)) || typeof description !== 'string' || !description.trim()
    || /[\r\n]/.test(description)
    || !['sonnet', 'opus', 'haiku', 'inherit'].includes(model)
    || (effort !== undefined && !['low', 'medium', 'high', 'max'].includes(effort))
    || (readOnly !== undefined && typeof readOnly !== 'boolean')
    || (tools !== undefined
      && (!Array.isArray(tools) || !tools.length
        || tools.some((tool) => !['Read', 'Write', 'Edit', 'Grep', 'Glob', 'Bash'].includes(tool))))
    || (readOnly && (!tools || tools.includes('Write') || tools.includes('Edit')))
  ) { throw new Error('Проверь параметры роли ' + name) }
  const text = read('.agents/skills/' + name + '/SKILL.md')
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text)
  if (!match || !match[2].trim() || Bun.YAML.parse(match[1])?.name !== name) {
    throw new Error(
      'Проверь навык ' + name,
    )
  }
}

function sync() {
  const mode = process.argv[2] ?? '--check'
  if (!['--check', '--write'].includes(mode) || process.argv.length > 3) {
    throw new Error(
      'Укажи --check или --write',
    )
  }
  const roles = JSON.parse(read(source))
  if (!Array.isArray(roles) || !roles.length) { throw new Error('Нет ролей в ' + source) }
  const names = new Set()
  for (const role of roles) { validate(role, names) }
  const changes = []
  let extra = 0
  for (const [dir, ext] of clients) {
    const state = inspect(dir)
    if (state === 'outside') { throw new Error('Недопустимый каталог ' + dir) }
    if (state === 'ok') {
      for (const file of readdirSync(dir).sort()) {
        if (file.toLowerCase().endsWith(ext) && !roles.some((role) => role.name + ext === file)) {
          console.error('Лишняя роль:', dir + '/' + file)
          extra++
        }
      }
    }
    for (const role of roles) {
      const file = dir + '/' + role.name + ext
      const expected = render(role, ext)
      const exists = inspect(file) !== 'missing'
      if (exists && (!lstatSync(file).isFile() || lstatSync(file).nlink > 1)) {
        throw new Error('Небезопасная цель ' + file)
      }
      const current = exists ? read(file) : ''
      if (current === expected) { continue }
      console.error(exists ? 'Расхождение:' : 'Отсутствует:', file)
      if (
        mode === '--write' && exists && !current.startsWith((ext === '.md' ? '---\n' : '') + '# ' + marker + '\n')
      ) { throw new Error('Сначала сохрани локальную роль отдельно: ' + file) }
      changes.push({ dir, file, expected, exists })
    }
  }
  if (mode === '--write' && !extra) {
    for (const { dir, file, expected, exists } of changes) {
      mkdirSync(dir, { recursive: true })
      writeFileSync(file, expected, { flag: exists ? 'w' : 'wx' })
    }
    console.log('Обновлено файлов:', changes.length)
    return 0
  }
  console.log('Ролей:', roles.length, 'расхождений:', changes.length, 'лишних:', extra)
  return extra || changes.length ? 1 : 0
}
try {
  process.exitCode = sync()
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
