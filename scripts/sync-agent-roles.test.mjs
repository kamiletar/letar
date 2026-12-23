import { expect, test } from 'bun:test'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function fixture(run) {
  const root = mkdtempSync(join(tmpdir(), 'letar-roles-'))
  const path = (file) => join(root, file)
  const put = (file, data) => writeFileSync(path(file), data)
  const read = (file) => readFileSync(path(file), 'utf8')
  const invoke = (arg = '--check') =>
    Bun.spawnSync([process.execPath, join(import.meta.dir, 'sync-agent-roles.mjs'), arg], { cwd: root })
  const role = { name: 'review', description: 'Ревью "кода"', model: 'sonnet', tools: ['Read'], readOnly: true }
  const source = '.agents/roles.json'
  const skill = '.agents/skills/review/SKILL.md'
  const claude = '.claude/agents/review.md'
  const codex = '.codex/agents/review.toml'
  try {
    mkdirSync(path('.agents/skills/review'), { recursive: true })
    put(source, JSON.stringify([role]))
    put(skill, '---\nname: review\ndescription: Обзор\n---\nБольшая инструкция')
    run({ root, put, read, invoke, role, source, skill, claude, codex })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('два клиента читают один навык без копии тела, повтор ничего не меняет', () =>
  fixture(({ invoke, read, claude, codex, role }) => {
    expect(invoke().exitCode).toBe(1)
    expect(invoke('--write').exitCode).toBe(0)
    const before = read(codex)
    const meta = Bun.YAML.parse(read(claude).split('---')[1])
    expect(meta.skills).toEqual(['review'])
    expect(meta.tools).toBe('Read')
    const agent = Bun.TOML.parse(before)
    expect(agent.name).toBe(meta.name)
    expect(agent.description).toBe(role.description)
    expect(agent.developer_instructions).toContain('.agents/skills/review/SKILL.md')
    expect(before + read(claude)).not.toContain('Большая инструкция')
    expect(invoke('--write').exitCode).toBe(0)
    expect(read(codex)).toBe(before)
    expect(invoke().exitCode).toBe(0)
  }))
test('находит дрейф и лишние роли, не затирает чужой TOML', () =>
  fixture(({ invoke, put, read, claude, codex }) => {
    expect(invoke('--write').exitCode).toBe(0)
    put(claude, read(claude) + 'лишняя инструкция')
    expect(invoke().exitCode).toBe(1)
    expect(invoke('--write').exitCode).toBe(0)
    put('.claude/agents/old.md', 'старое')
    expect(invoke().exitCode).toBe(1)
    put(codex, 'private')
    expect(invoke('--write').exitCode).not.toBe(0)
    expect(read(codex)).toBe('private')
  }))
test('не создаёт роли без навыка, с неверным именем, повтором или выходом за корень', () =>
  fixture(({ invoke, put, source, role, skill }) => {
    for (
      const roles of [[], [role, role], [{ ...role, name: '../review' }], [{ ...role, name: 'missing' }], [{
        ...role,
        tools: ['Write'],
      }]]
    ) {
      put(source, JSON.stringify(roles))
      expect(invoke('--write').exitCode).toBe(2)
    }
    put(source, JSON.stringify([role]))
    put(skill, '---\nname: other\n---\nТекст')
    expect(invoke('--write').exitCode).toBe(2)
  }))

test('check-all блокирует дрейф в чистой копии и не исправляет его в CI', () =>
  fixture(({ root, invoke, put, read, codex }) => {
    mkdirSync(join(root, 'scripts'))
    for (const file of ['check-all.mjs', 'check-skill-common.mjs', 'sync-agent-roles.mjs']) {
      copyFileSync(join(import.meta.dir, file), join(root, 'scripts', file))
    }
    const check = (...args) =>
      Bun.spawnSync([process.execPath, 'scripts/check-all.mjs', '--only=agent-roles', ...args], { cwd: root })
    expect(invoke('--write').exitCode).toBe(0)
    expect(check().exitCode).toBe(0)
    expect(check('--ci').exitCode).toBe(0)
    put(codex, 'локальная правка')
    expect(check('--ci').exitCode).toBe(1)
    expect(read(codex)).toBe('локальная правка')
  }))
