import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { newAppGenerator } from '../new-app/generator.js'
import { newLibGenerator } from '../new-lib/generator.js'
import { presetGenerator } from '../preset/generator.js'
import { skillsGenerator } from './generator.js'

const workspaceSkills = [
  'repo',
  'new-app',
  'new-lib',
  'project-skill',
  'end-session',
  'zenstack',
  'better-auth',
  'forms',
  'transcribe-call',
]
const clients = ['.agents', '.claude']

describe('навыки стартера', () => {
  it.each([undefined, 'games'] as const)('устанавливает навыки в пресет %s', async (example) => {
    const tree = createTreeWithEmptyWorkspace()
    await presetGenerator(tree, { workspaceName: 'outside', example })
    for (const client of clients) {
      for (const name of workspaceSkills) {
        expect(tree.read(`${client}/skills/${name}/SKILL.md`, 'utf8')).toContain(`name: ${name}\n`)
      }
      expect(tree.read(client + '/skills/transcribe-call/transcribe.py', 'utf8')).toContain('def transcribe_gigaam')
      expect(tree.read(client + '/skills/transcribe-call/references/setup.md', 'utf8')).toContain('torchaudio')
      const app = example === 'games' ? 'game-library' : 'web'
      expect(tree.exists(`apps/${app}/${client}/skills/project-${app}/SKILL.md`)).toBe(true)
      expect(tree.read(`${client}/skills/project-${app}/SKILL.md`, 'utf8')).toContain(
        `apps/${app}/.agents/skills/project-${app}/SKILL.md`,
      )
      if (example === 'games') {
        expect(tree.exists(`libs/game-library-domain/${client}/skills/project-game-library-domain/SKILL.md`)).toBe(true)
      }
    }
    expect(tree.read('CLAUDE.md', 'utf8')).toBe('@AGENTS.md\n')
  })

  it('добавляет переносимые навыки при создании приложения и библиотеки', async () => {
    const tree = createTreeWithEmptyWorkspace()
    newAppGenerator(tree, { name: 'catalog', scope: 'outside' })
    await newLibGenerator(tree, { name: 'catalog-domain', scope: 'outside', react: true })

    for (
      const [root, name] of [['apps/catalog', 'project-catalog'], ['libs/catalog-domain', 'project-catalog-domain']]
    ) {
      const skill = `skills/${name}/SKILL.md`
      const codex = tree.read(`${root}/.agents/${skill}`, 'utf8')
      expect(codex).toContain(`name: ${name}\n`)
      expect(tree.read(`${root}/.claude/${skill}`, 'utf8')).toContain(`../../../.agents/${skill}`)
      expect(tree.read(`${root}/AGENTS.md`, 'utf8')).toContain(`.agents/${skill}`)
    }
  })

  it('проверяет связь без записи, переносит одинаковые копии и защищает правки команды', () => {
    const tree = createTreeWithEmptyWorkspace()
    const project = 'catalog'
    const root = 'products/catalog'
    const codex = `${root}/.agents/skills/project-catalog/SKILL.md`
    const claude = `${root}/.claude/skills/project-catalog/SKILL.md`
    const check = () => skillsGenerator(tree, { project, check: true })
    const link = () => skillsGenerator(tree, { project, link: true })
    tree.write(`${root}/project.json`, JSON.stringify({ name: project, projectType: 'application' }))
    const before = tree.listChanges()
    expect(check).toThrow(/SKILL.md/)
    expect(tree.listChanges()).toEqual(before)
    skillsGenerator(tree, { project })
    check()
    const original = tree.read(codex, 'utf8') ?? ''
    const pointer = tree.read(claude, 'utf8') ?? ''
    tree.write(claude, original.replaceAll('\n', '\r\n'))
    expect(check).toThrow(/--link/)
    link()
    expect(tree.read(claude, 'utf8')).toBe(pointer)
    tree.write(codex, original + '\nОбновление с другой машины.\n')
    check()
    link()
    expect(tree.read(claude, 'utf8')).toBe(pointer)
    tree.write(claude, original + '\nОсобые правила Claude.\n')
    expect(check).toThrow(/SKILL.md/)
    expect(link).toThrow(/вручную/)
    expect(tree.read(claude, 'utf8')).toContain('Особые правила')
    expect(tree.read(codex, 'utf8')).toContain('Обновление')
    tree.write(claude, pointer)
    tree.delete(codex)
    expect(check).toThrow(/SKILL.md/)
    expect(() => skillsGenerator(tree, { project })).toThrow(/восстанови/i)
    expect(tree.exists(codex)).toBe(false)
    expect(() => skillsGenerator(tree, { check: true })).toThrow(/--project/)
  })

  it('сохраняет настроенный end-session и добавляет его недостающую копию', () => {
    const tree = createTreeWithEmptyWorkspace()
    const path = 'skills/end-session/SKILL.md'
    const customSkill = '---\nname: end-session\ndescription: Завершение сессии по правилам команды.\n---\n'
    tree.write(`.agents/${path}`, customSkill)

    skillsGenerator(tree, {})

    expect(tree.read(`.agents/${path}`, 'utf8')).toBe(customSkill)
    expect(tree.read(`.claude/${path}`, 'utf8')).toBe(customSkill)
  })

  it('сохраняет скрипт команды и добавляет отсутствующие файлы навыка', () => {
    const tree = createTreeWithEmptyWorkspace()
    const script = 'skills/transcribe-call/transcribe.py'
    const customScript = '# Настройки команды\n'
    tree.write('.agents/' + script, customScript)

    skillsGenerator(tree, {})
    const changes = tree.listChanges()
    skillsGenerator(tree, {})

    expect(tree.read('.agents/' + script, 'utf8')).toBe(customScript)
    expect(tree.read('.claude/' + script, 'utf8')).toBe(customScript)
    expect(tree.exists('.claude/skills/transcribe-call/references/setup.md')).toBe(true)
    expect(tree.listChanges()).toEqual(changes)
  })

  it('упаковывает тот же скрипт, что использует навык Letar', () => {
    const bundled = readFileSync(new URL('./files-workspace/transcribe-call/transcribe.py', import.meta.url), 'utf8')
    const local = readFileSync(
      new URL('../../../../../.agents/skills/transcribe-call/transcribe.py', import.meta.url),
      'utf8',
    )
    expect(bundled.replaceAll('\r\n', '\n')).toBe(local.replaceAll('\r\n', '\n'))
  })

  it('дооснащает существующий проект и сохраняет собственные правила и навыки', () => {
    const tree = createTreeWithEmptyWorkspace()
    const app = 'products/catalog'
    const codex = `${app}/.agents/skills/project-catalog/SKILL.md`
    const claude = `${app}/.claude/skills/project-catalog/SKILL.md`
    const customSkill = '---\nname: project-catalog\ndescription: Правила команды.\n---\n'
    tree.write(`${app}/project.json`, JSON.stringify({ name: 'catalog', projectType: 'application' }))
    tree.write(`${app}/AGENTS.md`, '# Правила проекта\n')
    tree.write(claude, customSkill)
    tree.write('.agents/skills/project-catalog/SKILL.md', '# Настройки команды в workspace\n')
    tree.write('AGENTS.md', '# Правила workspace\n')
    tree.write('CLAUDE.md', '# Правила Claude Code\n')

    skillsGenerator(tree, {})
    skillsGenerator(tree, { project: 'catalog' })
    const changes = tree.listChanges()
    skillsGenerator(tree, {})
    skillsGenerator(tree, { project: 'catalog' })

    expect(tree.listChanges()).toEqual(changes)
    expect(tree.read(codex, 'utf8')).toBe(customSkill)
    expect(tree.read(claude, 'utf8')).toBe(customSkill)
    expect(tree.read('.agents/skills/project-catalog/SKILL.md', 'utf8')).toBe('# Настройки команды в workspace\n')
    expect(tree.read('.claude/skills/project-catalog/SKILL.md', 'utf8')).toBe('# Настройки команды в workspace\n')
    expect(tree.read(`${app}/AGENTS.md`, 'utf8')).toBe('# Правила проекта\n')
    expect(tree.read('CLAUDE.md', 'utf8')).toBe('# Правила Claude Code\n')
    expect(tree.read('.agents/skills/end-session/SKILL.md', 'utf8')).toBe(
      readFileSync(new URL('./files-workspace/end-session/SKILL.md', import.meta.url), 'utf8'),
    )
  })
})
