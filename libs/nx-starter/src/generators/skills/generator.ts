import { joinPathFragments, readProjectConfiguration, type Tree } from '@nx/devkit'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'

const workspaceSkills = new URL('./files-workspace/', import.meta.url)
const projectTemplate = new URL('./files-project/SKILL.md', import.meta.url)

function addFile(tree: Tree, path: string, content: string | Buffer) {
  if (!tree.exists(path)) { tree.write(path, content) }
}

function addSkill(tree: Tree, root: string, name: string, content: Buffer) {
  const codexPath = joinPathFragments(root, '.agents/skills', name, 'SKILL.md')
  const claudePath = joinPathFragments(root, '.claude/skills', name, 'SKILL.md')
  const existing = tree.read(codexPath) ?? tree.read(claudePath)
  addFile(tree, codexPath, existing ?? content)
  addFile(tree, claudePath, existing ?? content)
}

export function installWorkspaceSkills(tree: Tree) {
  for (const entry of readdirSync(workspaceSkills, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      addSkill(tree, '', entry.name, readFileSync(new URL(`${entry.name}/SKILL.md`, workspaceSkills)))
    }
  }
  if (tree.exists('AGENTS.md')) { addFile(tree, 'CLAUDE.md', '@AGENTS.md\n') }
}

export function installProjectSkill(tree: Tree, root: string, project: string) {
  const base = `project-${project.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`
  const name = base.length <= 64
    ? base
    : `${base.slice(0, 55)}-${createHash('sha256').update(project).digest('hex').slice(0, 8)}`
  const content = readFileSync(projectTemplate, 'utf8').replaceAll('__SKILL_NAME__', name)
  addSkill(tree, root, name, Buffer.from(content))
  addFile(
    tree,
    joinPathFragments(root, 'AGENTS.md'),
    `# ${name}\n\nОткрой [навык проекта](.agents/skills/${name}/SKILL.md) перед работой.\n`
      + 'Здесь храни общие правила команды, которые нужны в каждом checkout проекта.\n',
  )
  addFile(tree, joinPathFragments(root, 'CLAUDE.md'), '@AGENTS.md\n')
}

export function skillsGenerator(tree: Tree, { project }: { project?: string }) {
  if (project === undefined) {
    installWorkspaceSkills(tree)
    return
  }
  const { root } = readProjectConfiguration(tree, project)
  if (!root || root === '.') { throw new Error('Навык проекта нужен проекту с отдельным каталогом.') }
  installProjectSkill(tree, root, project)
}
