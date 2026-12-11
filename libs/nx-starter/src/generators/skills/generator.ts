import { joinPathFragments, readProjectConfiguration, type Tree } from '@nx/devkit'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { installFormMcp } from './form-mcp.js'
import { projectSkillName, workspaceProjectSkill } from './project-skill.js'
import publishedSkills from './workspace-skills-0.4.3.json' with { type: 'json' }

const workspaceSkills = new URL('./files-workspace/', import.meta.url)
const projectTemplate = new URL('./files-project/SKILL.md', import.meta.url)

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

function workspaceSkillEntry(name: string) {
  const core = readFileSync(new URL(`${name}/SKILL.md`, workspaceSkills), 'utf8')
  const frontmatter = core.replaceAll('\r\n', '\n').match(/^---\n[\s\S]+?\n---\n/)?.[0]
  if (!frontmatter) { throw new Error(`У навыка ${name} отсутствуют метаданные.`) }
  return Buffer.from(
    frontmatter
      + `\nОткрой базовые инструкции установленного Starter: \`node_modules/@letar/nx/generators/skills/files-workspace/${name}/SKILL.md\`.\n`
      + `Если в workspace есть \`docs/skills/${name}.md\`, прочитай и его. Применяй правила команды к этой задаче.\n`,
  )
}

export function installWorkspaceSkills(tree: Tree, { migratePublished = false } = {}) {
  const fingerprints: Readonly<Record<string, string>> = publishedSkills
  for (const entry of readdirSync(workspaceSkills, { withFileTypes: true })) {
    if (!entry.isDirectory()) { continue }
    const name = entry.name
    const content = workspaceSkillEntry(name)
    if (migratePublished && fingerprints[name]) {
      for (const path of skillPaths('', name)) {
        const current = tree.read(path, 'utf8')
        const hash = current && createHash('sha256').update(current.replaceAll('\r\n', '\n')).digest('hex')
        if (hash === fingerprints[name]) { tree.write(path, content) }
      }
    }
    addSkill(tree, '', name, content)
  }
  installFormMcp(tree)
  if (tree.exists('AGENTS.md')) { addFile(tree, 'CLAUDE.md', '@AGENTS.md\n') }
}

export function installProjectSkill(tree: Tree, root: string, project: string) {
  const name = projectSkillName(project)
  const content = readFileSync(projectTemplate, 'utf8').replaceAll('__SKILL_NAME__', name)
  addSkill(tree, root, name, Buffer.from(content))
  addSkill(tree, '', name, Buffer.from(workspaceProjectSkill(root, name)))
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
