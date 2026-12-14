import { joinPathFragments, readProjectConfiguration, type Tree } from '@nx/devkit'
import { readdirSync, readFileSync } from 'node:fs'
import { claudeProjectSkill, projectSkillName, workspaceProjectSkill } from './project-skill.js'

const workspaceSkills = new URL('./files-workspace/', import.meta.url)
const projectTemplate = new URL('./files-project/SKILL.md', import.meta.url)

function addFile(tree: Tree, path: string, content: string | Buffer) {
  if (!tree.exists(path)) { tree.write(path, content) }
}

function addSkillFile(tree: Tree, root: string, name: string, path: string, content: Buffer) {
  const codexPath = joinPathFragments(root, '.agents/skills', name, path)
  const claudePath = joinPathFragments(root, '.claude/skills', name, path)
  const existing = tree.read(codexPath) ?? tree.read(claudePath)
  addFile(tree, codexPath, existing ?? content)
  addFile(tree, claudePath, existing ?? content)
}

function addWorkspaceSkillFiles(tree: Tree, skill: string, directory: URL, parent = '') {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = joinPathFragments(parent, entry.name)
    if (entry.isDirectory()) {
      addWorkspaceSkillFiles(tree, skill, new URL(entry.name + '/', directory), path)
    } else if (entry.isFile()) {
      addSkillFile(tree, '', skill, path, readFileSync(new URL(entry.name, directory)))
    }
  }
}

export function installWorkspaceSkills(tree: Tree) {
  for (const entry of readdirSync(workspaceSkills, { withFileTypes: true })) {
    if (entry.isDirectory()) { addWorkspaceSkillFiles(tree, entry.name, new URL(entry.name + '/', workspaceSkills)) }
  }
  if (tree.exists('AGENTS.md')) { addFile(tree, 'CLAUDE.md', '@AGENTS.md\n') }
}

interface SkillOptions {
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
  addSkillFile(tree, '', name, 'SKILL.md', Buffer.from(workspaceProjectSkill(root, name)))
  addFile(
    tree,
    joinPathFragments(root, 'AGENTS.md'),
    `# ${name}\n\nОткрой [навык проекта](.agents/skills/${name}/SKILL.md) перед работой.\n`
      + 'Здесь храни общие правила команды, которые нужны в каждом checkout проекта.\n',
  )
  addFile(tree, joinPathFragments(root, 'CLAUDE.md'), '@AGENTS.md\n')
}

export function skillsGenerator(tree: Tree, options: SkillOptions) {
  const { project, check, link } = options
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
