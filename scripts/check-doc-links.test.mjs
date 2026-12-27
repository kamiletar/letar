import { expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { auditDocLinks } from './check-doc-links.mjs'

test('различает битые пути, якоря и недоступные подмодули', () => {
  const root = mkdtempSync(join(tmpdir(), 'letar-doc-links-'))
  function write(path, text) {
    const file = join(root, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, text)
  }
  try {
    write('.gitmodules', '[submodule "private"]\n\tpath = .claude/private\n[submodule "app"]\n\tpath = apps/active\n')
    write('apps/active/.git', 'gitdir: elsewhere\n')
    write('.claude/rules/libs.md', [
      '# Новый **пакет**',
      '',
      '# Новый пакет',
      '',
      '<a name="manual"></a>',
      '',
      '## ⚠️ Важный случай',
      '',
      '## Нормы {#custom-id}',
      '',
      '~~~md',
      '# Заголовок примера',
      '~~~',
    ].join('\n'))
    write('.claude/docs/guide.md', [
      '# Свой якорь',
      '',
      '[корневой](/.claude/rules/libs.md#новый-пакет)',
      '[относительный](../rules/libs.md#новый-пакет-1)',
      '[ручной](../rules/libs.md#manual)',
      '[emoji](../rules/libs.md#-важный-случай)',
      '[явный](../rules/libs.md#custom-id)',
      '[свой](#свой-якорь)',
      '[ссылка][правило]',
      '[битая ссылка][сломано]',
      '',
      '[правило]: ../rules/libs.md#новый-пакет',
      '[сломано]: unresolved.md',
      '[старый путь](libs.md)',
      '[нет якоря](../rules/libs.md#заголовок-примера)',
      '[приватный](/.claude/private/guide.md)',
      '[отсутствует в полученном подмодуле](/apps/active/missing.md)',
      '[за деревом](../../../outside.md)',
      '[внешняя](https://example.com/ignored)',
      '',
      '~~~md',
      '[пример](ignored.md)',
      '~~~',
      '',
      '`[inline](ignored.md)`',
    ].join('\n'))

    const result = auditDocLinks(root, ['.claude/docs/guide.md'])
    expect(result.broken).toEqual([
      { source: '.claude/docs/guide.md', target: 'unresolved.md', reason: 'путь не найден' },
      { source: '.claude/docs/guide.md', target: 'libs.md', reason: 'путь не найден' },
      { source: '.claude/docs/guide.md', target: '../rules/libs.md#заголовок-примера', reason: 'якорь не найден' },
      { source: '.claude/docs/guide.md', target: '/apps/active/missing.md', reason: 'путь не найден' },
      { source: '.claude/docs/guide.md', target: '../../../outside.md', reason: 'за пределами репозитория' },
    ])
    expect(result.unavailable).toEqual([
      { source: '.claude/docs/guide.md', target: '/.claude/private/guide.md' },
    ])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
