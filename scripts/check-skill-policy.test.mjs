import { expect, test } from 'bun:test'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fixture } from './check-skill-fixture.mjs'
test('проверяет имя, описание и режим вызова в обоих клиентах', () =>
  fixture(({ put, scan }) => {
    const file = '.agents/skills/demo/SKILL.md'
    const good = '---\nname: demo\ndescription: Тест\n---\n# Заголовок'
    put(file, good)
    expect(scan('policy')[0]).toBe(0)
    put(file, good.replace('name: demo', 'name: test\ndisable-model-invocation: true'))
    const [code, out] = scan('policy')
    expect(code).toBe(1)
    expect(out).toContain('name')
    expect(out).toContain('allow_implicit_invocation')
  }))

test('применяет явный запрет в обе стороны и не принимает строку вместо флага', () =>
  fixture(({ put, scan, dir }) => {
    const file = '.agents/skills/demo/SKILL.md'
    const settings = '.agents/skills/demo/agents/openai.yaml'
    mkdirSync(join(dir, 'agents'))
    const header = '---\nname: demo\ndescription: Тест\n'
    put(file, header + '---')
    put(settings, 'policy:\n  allow_implicit_invocation: false')
    expect(scan('policy')[0]).toBe(1)
    put(file, header + 'disable-model-invocation: true\n---')
    expect(scan('policy')[0]).toBe(0)
    put(settings, 'policy:\n  allow_implicit_invocation: "false"')
    expect(scan('policy')[0]).toBe(1)
    put(file, '---\nname: [\n---')
    expect(scan('policy')[0]).toBe(1)
  }))
