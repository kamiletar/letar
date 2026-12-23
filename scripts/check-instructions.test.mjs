import { expect, test } from 'bun:test'
import { validatePair } from './check-instructions.mjs'

test('обёртка импортирует локальный источник, заглушки и устаревшие команды отклоняются', () => {
  expect(validatePair('# Проект', '@AGENTS.md\n')).toEqual([])
  for (
    const [source, wrapper] of [
      ['', '@AGENTS.md'],
      ['# app', ''],
      ['# app', '@../../AGENTS.md'],
      ['# app', '@AGENTS.md\nКопия'],
      ['Дополнительные правила приложения отсутствуют.', '@AGENTS.md'],
      ['Запусти `nx format`', '@AGENTS.md'],
    ]
  ) { expect(validatePair(source, wrapper).length).toBeGreaterThan(0) }
  expect(validatePair('Не запускай `nx format`', '@AGENTS.md')).toEqual([])
})
