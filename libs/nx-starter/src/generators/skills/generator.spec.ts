import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing'
import { readFileSync } from 'node:fs'
import { parse } from 'smol-toml'
import { describe, expect, it } from 'vitest'
import { readStarter } from '../../upgrade/manifest.js'
import { newAppGenerator } from '../new-app/generator.js'
import { newLibGenerator } from '../new-lib/generator.js'
import { presetGenerator } from '../preset/generator.js'
import { installWorkspaceWorkflow } from '../preset/workspace-workflow.js'
import { installWorkspaceSkills, skillsGenerator } from './generator.js'

const workspaceSkills = [
  'idea-to-roadmap',
  'repo',
  'update-deps',
  'update-starter',
  'new-app',
  'new-lib',
  'project-skill',
  'end-session',
  'zenstack',
  'better-auth',
  'forms',
  'nextjs-expert',
  'nx-monorepo',
  'chakra-theming',
  'test-coverage-analyzer',
]
const clients = ['.agents', '.claude']
const developmentSkills = [
  'e2e-test-writer',
  'auth-policy-validator',
  'security-auditor',
  'tanstack-query',
  'i18n-multilingual',
  'image-optimization',
  'pwa-offline',
  'ecommerce-patterns',
  'marketing-copy',
  'offer-strategy',
  'art-direction',
  'landing-page-design',
  'mobile-ui',
  'ui-ux-audit',
  'search-indexing-check',
]

describe('навыки стартера', () => {
  it.each([undefined, 'games'] as const)('устанавливает навыки в пресет %s', async (example) => {
    const tree = createTreeWithEmptyWorkspace()
    await presetGenerator(tree, { workspaceName: 'outside', example })
    const scripts = JSON.parse(tree.read('package.json', 'utf8')).scripts
    expect(scripts['update-starter']).toBe('letar-update-starter')
    expect(scripts.check).toContain(scripts['tasks:check'])
    expect(JSON.parse(tree.read('tasks/tasks.json', 'utf8'))).toEqual({
      project: 'outside',
      prefix: 'REPO',
      frozen: [],
    })
    expect(tree.read('tasks/README.md', 'utf8')).toContain('bun run tasks:check')
    expect(tree.read('CHANGELOG.md', 'utf8')).toContain('## [Unreleased]')
    for (const client of clients) {
      for (const name of [...workspaceSkills, ...developmentSkills]) {
        expect(tree.read(`${client}/skills/${name}/SKILL.md`, 'utf8')).toContain(`name: ${name}\n`)
      }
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
    const mcpArgs = ['x', '--package', '@letar/form-mcp@2.7.0', 'form-mcp']
    expect(JSON.parse(tree.read('.mcp.json', 'utf8'))).toEqual({
      mcpServers: { 'form-mcp': { type: 'stdio', command: 'bun', args: mcpArgs } },
    })
    expect(parse(tree.read('.codex/config.toml', 'utf8'))).toEqual({
      mcp_servers: { 'form-mcp': { command: 'bun', args: mcpArgs } },
    })
    expect(tree.read('AGENTS.md', 'utf8')).toContain('](.agents/skills/idea-to-roadmap/SKILL.md)')
    expect(tree.read('AGENTS.md', 'utf8')).toContain('«продолжим»')
    expect(tree.read('.letar/AGENTS.base.md', 'utf8')).toContain('](../.agents/skills/idea-to-roadmap/SKILL.md)')
    const skill = tree.read('.agents/skills/idea-to-roadmap/SKILL.md', 'utf8')
    expect(skill).toContain('node_modules/@letar/nx/generators/skills/files-workspace/idea-to-roadmap/SKILL.md')
    expect(readFileSync(new URL('./files-workspace/idea-to-roadmap/SKILL.md', import.meta.url), 'utf8')).toContain(
      '«Продолжим»',
    )
    expect(tree.read('.claude/skills/idea-to-roadmap/SKILL.md', 'utf8')).toBe(skill)
  })

  it('подключает выбранные навыки для двух клиентов и сохраняет инструкции команды', () => {
    const tree = createTreeWithEmptyWorkspace()
    for (const skill of developmentSkills) {
      skillsGenerator(tree, { skill })
      for (const client of clients) {
        expect(tree.read(`${client}/skills/${skill}/SKILL.md`, 'utf8')).toContain(
          `node_modules/@letar/nx/generators/skills/files-optional/${skill}/SKILL.md`,
        )
      }
    }
    const custom = '.agents/skills/mobile-ui/SKILL.md'
    tree.write(custom, 'Правило команды')
    skillsGenerator(tree, { skill: 'mobile-ui' })
    expect(tree.read(custom, 'utf8')).toBe('Правило команды')
    expect(tree.exists('.agents/skills/nextjs-expert/SKILL.md')).toBe(false)
    skillsGenerator(tree, { skill: 'nextjs-expert' })
    expect(tree.read('.agents/skills/nextjs-expert/SKILL.md', 'utf8')).toContain(
      'files-workspace/nextjs-expert/SKILL.md',
    )
    expect(() => skillsGenerator(tree, { skill: '../mobile-ui' })).toThrow(/доступны/i)
    expect(() => skillsGenerator(tree, { skill: 'mobile-ui', project: 'web' })).toThrow(/--skill/)
  })

  it('добавляет навыки при обновлении с 0.5.8 и сохраняет локальные инструкции', async () => {
    const tree = createTreeWithEmptyWorkspace()
    await presetGenerator(tree, { workspaceName: 'outside' })
    const path = '.letar/starter.json'
    const previousVersion = '0.5.8'
    const manifest = JSON.parse(tree.read(path, 'utf8'))
    tree.write(path, JSON.stringify({ ...manifest, starterVersion: previousVersion, pluginVersion: previousVersion }))
    expect(readStarter(tree).starterVersion).toBe(previousVersion)
    const artDirection = '.agents/skills/art-direction/SKILL.md'
    const claudeArtDirection = '.claude/skills/art-direction/SKILL.md'
    const local = 'Локальные правила арт-дирекшена'
    for (const client of clients) {
      for (const skill of developmentSkills) {
        tree.delete(`${client}/skills/${skill}/SKILL.md`)
      }
    }
    tree.write(artDirection, local)
    installWorkspaceSkills(tree)
    expect(tree.read(artDirection, 'utf8')).toBe(local)
    expect(tree.read(claudeArtDirection, 'utf8')).toBe(local)
    for (const skill of developmentSkills.filter((name) => name !== 'art-direction')) {
      const codex = tree.read(`.agents/skills/${skill}/SKILL.md`, 'utf8')
      expect(codex).toContain(`name: ${skill}\n`)
      expect(tree.read(`.claude/skills/${skill}/SKILL.md`, 'utf8')).toBe(codex)
    }
  })

  it('добавляет проверку к командам и сохраняет ченджлог и очередь команды', () => {
    const tree = createTreeWithEmptyWorkspace()
    tree.write(
      'package.json',
      JSON.stringify({
        name: 'outside',
        version: '2.7.0',
        scripts: { check: 'bun run check:team', tasks: 'bun scripts/tasks.mjs' },
      }),
    )
    const preserved = {
      'CHANGELOG.md': '# Наш ченджлог\n',
      'tasks/README.md': '# Наши задачи\n',
      'tasks/tasks.json': '{"project":"local","prefix":"OL"}\n',
      'tasks/OL-001-local.md': 'Задача команды\n',
    }
    for (const [path, content] of Object.entries(preserved)) { tree.write(path, content) }

    installWorkspaceWorkflow(tree)
    installWorkspaceWorkflow(tree)

    expect(JSON.parse(tree.read('package.json', 'utf8'))).toMatchObject({
      version: '2.7.0',
      scripts: {
        tasks: 'bun scripts/tasks.mjs',
        'tasks:check': 'letar-tasks --root . check',
        check: 'letar-tasks --root . check && bun run check:team',
      },
    })
    for (const [path, content] of Object.entries(preserved)) {
      expect(tree.read(path, 'utf8')).toBe(content)
    }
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

  it('обновляет неизменённые навыки 0.4.3 и сохраняет файлы команды при повторном запуске', () => {
    const tree = createTreeWithEmptyWorkspace()
    const claude = '.claude/skills/forms/SKILL.md'
    const codex = '.agents/skills/forms/SKILL.md'
    const original = readFileSync(new URL('../../../fixtures/forms-0.4.3.md', import.meta.url), 'utf8')
    const custom = original + '\nОсобое правило команды.\n'
    const overlay = 'docs/skills/forms.md'
    tree.write(claude, original.replaceAll('\r\n', '\n').replaceAll('\n', '\r\n'))
    tree.write(codex, custom)
    tree.write(overlay, 'Дополнения команды.')

    installWorkspaceSkills(tree, { migratePublished: true })
    expect(tree.read(claude, 'utf8')).toContain(
      'node_modules/@letar/nx/generators/skills/files-workspace/forms/SKILL.md',
    )
    expect(tree.read(codex, 'utf8')).toBe(custom)
    expect(tree.read(overlay, 'utf8')).toBe('Дополнения команды.')

    const changes = tree.listChanges()
    installWorkspaceSkills(tree, { migratePublished: true })
    expect(tree.listChanges()).toEqual(changes)
  })

  it('дополняет настройки MCP и сохраняет файлы команды', () => {
    const tree = createTreeWithEmptyWorkspace()
    const codex = '# Локальная настройка команды\r\n[mcp_servers.existing]\r\nurl = "https://example.org/mcp"\r\n'
    const existing = { type: 'http', url: 'https://example.org/mcp' }
    const customSkill = '# Свой порядок обновления'
    tree.write('.codex/config.toml', codex)
    tree.write('.mcp.json', JSON.stringify({ other: true, mcpServers: { existing } }))
    tree.write('.agents/skills/update-deps/SKILL.md', customSkill)

    skillsGenerator(tree, {})
    const codexConfig = tree.read('.codex/config.toml', 'utf8')
    expect(codexConfig.startsWith(codex)).toBe(true)
    expect(parse(codexConfig)).toMatchObject({
      mcp_servers: { existing: { url: existing.url }, 'form-mcp': { command: 'bun' } },
    })
    expect(JSON.parse(tree.read('.mcp.json', 'utf8'))).toMatchObject({
      other: true,
      mcpServers: { existing, 'form-mcp': { type: 'stdio', command: 'bun' } },
    })
    expect(tree.read('.agents/skills/update-deps/SKILL.md', 'utf8')).toBe(customSkill)

    const changes = tree.listChanges()
    skillsGenerator(tree, {})
    expect(tree.listChanges()).toEqual(changes)
  })

  it('сохраняет собственные настройки form-mcp при установке навыков', () => {
    const tree = createTreeWithEmptyWorkspace()
    const codex = 'mcp_servers = { form-mcp = { command = "custom" } }\n'
    const claude = '{"mcpServers":{"form-mcp":{"command":"custom"}}}\n'
    tree.write('.codex/config.toml', codex)
    tree.write('.mcp.json', claude)

    skillsGenerator(tree, {})
    expect(tree.read('.codex/config.toml', 'utf8')).toBe(codex)
    expect(tree.read('.mcp.json', 'utf8')).toBe(claude)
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
    expect(tree.read('.agents/skills/end-session/SKILL.md', 'utf8')).toContain('docs/skills/end-session.md')
  })
})
