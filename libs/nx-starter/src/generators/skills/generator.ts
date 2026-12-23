import { joinPathFragments, readProjectConfiguration, type Tree } from '@nx/devkit'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { installFormMcp } from './form-mcp.js'
import { claudeProjectSkill, projectSkillName, workspaceProjectSkill } from './project-skill.js'
import publishedSkills from './workspace-skills-0.4.3.json' with { type: 'json' }

const workspaceSkills = new URL('./files-workspace/', import.meta.url)
const optionalSkills = new URL('./files-optional/', import.meta.url)
const projectTemplate = new URL('./files-project/SKILL.md', import.meta.url)
const defaultDevelopmentSkills = [
  'art-direction',
  'auth-policy-validator',
  'e2e-test-writer',
  'ecommerce-patterns',
  'i18n-multilingual',
  'image-optimization',
  'landing-page-design',
  'marketing-copy',
  'mobile-ui',
  'offer-strategy',
  'pwa-offline',
  'search-indexing-check',
  'security-auditor',
  'tanstack-query',
  'ui-ux-audit',
]

function addFile(tree: Tree, path: string, content: string | Buffer) {
  if (!tree.exists(path)) { tree.write(path, content) }
}

function addSkill(tree: Tree, root: string, name: string, content: Buffer) {
  const [codexPath, claudePath] = skillPaths(root, name)
  const existing = tree.read(codexPath) ?? tree.read(claudePath)
  addFile(tree, codexPath, existing ?? content)
  addFile(tree, claudePath, existing ?? content)
}

function skillPaths(root: string, name: string) {
  return [
    joinPathFragments(root, '.agents/skills', name, 'SKILL.md'),
    joinPathFragments(root, '.claude/skills', name, 'SKILL.md'),
  ] as const
}

function workspaceSkillEntry(name: string, directory: URL) {
  const core = readFileSync(new URL(`${name}/SKILL.md`, directory), 'utf8')
  const frontmatter = core.replaceAll('\r\n', '\n').match(/^---\n[\s\S]+?\n---\n/)?.[0]
  if (!frontmatter) { throw new Error(`У навыка ${name} отсутствуют метаданные.`) }
  const packagePath = directory === workspaceSkills ? 'files-workspace' : 'files-optional'
  return Buffer.from(
    frontmatter
      + `\nОткрой базовые инструкции установленного Starter: \`node_modules/@letar/nx/generators/skills/${packagePath}/${name}/SKILL.md\`.\n`
      + `Если в workspace есть \`docs/skills/${name}.md\`, прочитай и его. Применяй правила команды к этой задаче.\n`,
  )
}

export function installWorkspaceSkills(tree: Tree, { migratePublished = false } = {}) {
  const fingerprints: Readonly<Record<string, string>> = publishedSkills
  for (const entry of readdirSync(workspaceSkills, { withFileTypes: true })) {
    if (!entry.isDirectory()) { continue }
    const name = entry.name
    const content = workspaceSkillEntry(name, workspaceSkills)
    if (migratePublished && fingerprints[name]) {
      for (const path of skillPaths('', name)) {
        const current = tree.read(path, 'utf8')
        const hash = current && createHash('sha256').update(current.replaceAll('\r\n', '\n')).digest('hex')
        if (hash === fingerprints[name]) { tree.write(path, content) }
      }
    }
    addSkill(tree, '', name, content)
  }
  // Сохраняем пути, на которые ссылаются инструкции, установленные в версии 0.5.8.
  for (const name of defaultDevelopmentSkills) {
    addSkill(tree, '', name, workspaceSkillEntry(name, optionalSkills))
  }
  installFormMcp(tree)
  if (tree.exists('AGENTS.md')) { addFile(tree, 'CLAUDE.md', '@AGENTS.md\n') }
}

interface SkillOptions {
  skill?: string
  project?: string
  check?: boolean
  link?: boolean
}

export function installProjectSkill(tree: Tree, root: string, project: string, options: SkillOptions = {}) {
  const name = projectSkillName(project)
  const source = joinPathFragments(root, '.agents/skills', name, 'SKILL.md')
  const entry = joinPathFragments(root, '.claude/skills', name, 'SKILL.md')
  const canonical = tree.read(source, 'utf8')?.replaceAll('\r\n', '\n')
  const current = tree.read(entry, 'utf8')?.replaceAll('\r\n', '\n')
  const pointer = claudeProjectSkill(name)
  const missingSource = canonical === undefined && (options.check || current === pointer)
  if (missingSource || canonical === pointer || canonical?.trim() === '') {
    throw new Error(`Восстанови общий навык ${source} из Git.`)
  }
  if (options.check) {
    if (current !== pointer) {
      throw new Error(
        `Проверь ${entry} и ${source}. Для перехода на общий навык запусти skills --project=${project} --link.`,
      )
    }
    return
  }
  if (options.link && current !== undefined && current !== pointer && current !== canonical) {
    throw new Error(`Сравни ${entry} с ${source} вручную. Перенеси дополнения и повтори --link с одинаковыми файлами.`)
  }
  const template = readFileSync(projectTemplate, 'utf8').replaceAll('__SKILL_NAME__', name)
  addFile(tree, source, current ?? template)
  if (current === undefined || (options.link && current !== pointer)) { tree.write(entry, pointer) }
  addSkill(tree, '', name, Buffer.from(workspaceProjectSkill(root, name)))
  addFile(
    tree,
    joinPathFragments(root, 'AGENTS.md'),
    `# ${name}\n\nОткрой [навык проекта](.agents/skills/${name}/SKILL.md) перед работой.\n`
      + 'Здесь храни общие правила команды, которые нужны в каждом checkout проекта.\n',
  )
  addFile(tree, joinPathFragments(root, 'CLAUDE.md'), '@AGENTS.md\n')
}

export function skillsGenerator(tree: Tree, options: SkillOptions) {
  const { project, check, link, skill } = options
  if (skill !== undefined) {
    if (project !== undefined || check || link) {
      throw new Error('Используй --skill отдельно от --project, --check и --link.')
    }
    const available = [workspaceSkills, optionalSkills].flatMap((directory) =>
      readdirSync(directory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => ({ name: entry.name, directory }))
    )
    const selected = available.find(({ name }) => name === skill)
    if (!selected) {
      throw new Error(`Неизвестный навык «${skill}». Доступны: ${available.map(({ name }) => name).sort().join(', ')}.`)
    }
    addSkill(tree, '', skill, workspaceSkillEntry(skill, selected.directory))
    return
  }
  if (check && link) { throw new Error('Выбери один режим: --check или --link.') }
  if (project === undefined) {
    if (check || link) { throw new Error('Укажи --project для проверки или переноса навыка.') }
    installWorkspaceSkills(tree)
    return
  }
  const { root } = readProjectConfiguration(tree, project)
  if (!root || root === '.') { throw new Error('Навык проекта нужен проекту с отдельным каталогом.') }
  installProjectSkill(tree, root, project, options)
}
