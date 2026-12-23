import { expect, test } from 'bun:test'
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { fixture } from './check-skill-fixture.mjs'

test('check-all различает пропуск, предупреждение, нарушение политики и ошибку чтения', () =>
  fixture(({ root, put }) => {
    for (const id of ['all', 'skill-references', 'skill-common', 'skill-inline', 'skill-policy']) {
      const script = 'check-' + id + '.mjs'
      copyFileSync(join(import.meta.dir, script), join(root, 'scripts', script))
    }
    const run = (...args) =>
      Bun.spawnSync([
        process.execPath,
        'scripts/check-all.mjs',
        '--only=skill-references,skill-inline,skill-policy',
        ...args,
      ], { cwd: root })
    put('.gitmodules', '[submodule "private"]\n path = apps/private\n')
    put('scripts/tasks.mjs', "switch(cmd){case 'show': break}")
    const file = '.agents/skills/demo/SKILL.md'
    const header = '---\nname: demo\ndescription: Пример\n---\n'
    put(file, header + '[файл](/apps/private/demo.md)')
    const ci = run('--ci')
    expect(ci.stdout.toString()).toContain('пропуск')
    expect(ci.exitCode).toBe(0)
    put(file, header + '[файл](нет.md)\n!`echo PRIVATE`')
    const warning = run()
    expect(warning.stdout.toString()).toContain('нет файла')
    expect(warning.exitCode).toBe(0)
    put(file, header.replace('demo', 'other'))
    expect(run().exitCode).toBe(1)
    put(file, header)
    put('scripts/tasks.mjs', '')
    expect(run('--ci').exitCode).toBe(1)
  }))
