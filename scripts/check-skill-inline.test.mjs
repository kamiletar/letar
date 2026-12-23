import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fixture } from './check-skill-fixture.mjs'

test('различает ограды и подстановки, не печатает и не исполняет команду', () =>
  fixture(({ put, scan, dir }) => {
    const file = '.agents/skills/demo/SKILL.md'
    const example = [
      '![картинка](demo.png)',
      '`текст`',
      '~~~sh',
      '!`echo PRIVATE`',
      '~~~',
      '```md',
      '!`echo PRIVATE`',
      '```',
    ].join('\r\n')
    put(file, example)
    const [code, info] = scan('inline')
    expect(code).toBe(0)
    expect(info).toContain('SKILL.md:4')
    expect(info).toContain('SKILL.md:7')
    put(file, '```!\necho PRIVATE\n```')
    const dynamic = scan('inline')
    expect(dynamic[0]).toBe(1)
    expect(dynamic[1]).toContain('SKILL.md:1 подстановка')
    const source = example + '\r\n!`echo PRIVATE\r\nline`'
    put(file, source)
    const [c, out] = scan('inline')
    expect(c).toBe(1)
    expect(out).toContain('SKILL.md:9')
    expect(out).not.toContain('PRIVATE')
    expect(readFileSync(join(dir, 'SKILL.md'), 'utf8')).toBe(source)
  }))
