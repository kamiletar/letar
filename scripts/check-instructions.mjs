import { execFileSync } from 'node:child_process'
import { check, inspect, read } from './check-skill-common.mjs'

export function validatePair(source, wrapper, root = false) {
  const errors = []
  if (!source.trim() || source.includes('Дополнительные правила приложения отсутствуют')) {
    errors.push('пустой источник или заглушка')
  }
  if (root ? wrapper.trim().split('\n')[0] !== '@AGENTS.md' : wrapper.trim() !== '@AGENTS.md') {
    errors.push('ожидается импорт @AGENTS.md')
  }
  if (/(?:^|запусти\s+|перед коммитом:\s*)`?nx format\b/im.test(source)) {
    errors.push('используй target format с указанием проектов')
  }
  return errors
}

if (import.meta.main) {
  check(() => {
    const git = (...args) =>
      execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).split('\0').filter(Boolean)
    const dirs = new Set([''])
    const files = new Set()
    let errors = 0
    // Включаем новые файлы и пропускаем удаления в рабочем дереве.
    function scan(prefix) {
      const paths = git(
        '-C',
        prefix || '.',
        'ls-files',
        '-z',
        '--cached',
        '--others',
        '--exclude-standard',
        '--',
        ':(icase)AGENTS.md',
        ':(icase)CLAUDE.md',
        ':(icase)*/AGENTS.md',
        ':(icase)*/CLAUDE.md',
      )
      for (const path of paths) {
        const file = prefix + path
        if (inspect(file) === 'missing') { continue }
        if (!/(^|\/)(AGENTS|CLAUDE)\.md$/.test(file)) {
          console.error('Неверный регистр', file)
          errors++
        }
        files.add(file)
        dirs.add(file.slice(0, file.lastIndexOf('/') + 1))
      }
    }
    scan('')
    let missing = 0
    for (const entry of git('ls-files', '--stage', '-z').filter((line) => line.startsWith('160000 '))) {
      const module = entry.split('\t')[1]
      if (inspect(module + '/.git') === 'ok') { scan(module + '/') }
      else { missing++ }
    }
    for (const dir of dirs) {
      const content = (name) => files.has(dir + name) ? read(dir + name) : ''
      for (const issue of validatePair(content('AGENTS.md'), content('CLAUDE.md'), !dir)) {
        console.error(dir || '.', issue)
        errors++
      }
    }
    if (missing) { console.warn('Неполное покрытие, отсутствует подмодулей:', missing) }
    console.log('Каталогов с инструкциями:', dirs.size, 'ошибок:', errors)
    return errors
  })
}
