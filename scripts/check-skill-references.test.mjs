import { expect, test } from 'bun:test'
import { fixture } from './check-skill-fixture.mjs'

test('проверяет ссылки, реальные подкоманды, маски и границы подмодуля', () =>
  fixture(({ put, scan }) => {
    put('.gitmodules', '[submodule "private"]\n path = apps/private\n')
    put('scripts/tasks.mjs', "switch (cmd) {\n case 'show': break\n}")
    put('.agents/skills/demo/doc.md', '# Нужный раздел\n<a id="ok"></a>')
    const good = [
      'docker compose exec -T app bun scripts/container.ts',
      '[локально](doc.md#нужный-раздел)',
      '[ID](doc.md#ok)',
      '[корень](/scripts/tasks.mjs?raw=1)',
      'bun scripts/tasks.mjs show LT-1',
      '[приватное](/apps/private/a.md)',
      '[URL](https://example.org)',
      'bun scripts/<пример>.mjs',
    ]
    const file = '.agents/skills/demo/SKILL.md'
    put(file, good.join('\n'))
    const result = scan('references')
    expect(result[0]).toBe(0)
    expect(result[1]).toContain('apps/private/a.md')
    expect(scan('references')).toEqual(result)
    put(
      file,
      [
        ...good,
        '[похожее](/apps/private-other/a.md)',
        'bun scripts/missing.mjs',
        'bun scripts/tasks.mjs bogus',
        '[вне](../../../../outside.md)',
        '[якорь](doc.md#bad)',
      ].join('\n'),
    )
    const [code, out] = scan('references')
    expect(code).toBe(1)
    for (const word of ['private-other', 'missing.mjs', 'bogus', 'outside.md', 'doc.md#bad']) {
      expect(out).toContain(word)
    }
  }))
test('отличает ошибку чтения от чистого прогона', () => fixture(({ scan }) => expect(scan('references')[0]).toBe(2)))
