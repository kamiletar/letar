import { type Tree, updateJson } from '@nx/devkit'
import { installWorkspaceWorkflow } from '../generators/preset/workspace-workflow.js'
import { installWorkspaceSkills } from '../generators/skills/generator.js'
import { recordPackageInput } from './record-package-input.js'
import { refreshAgents } from './refresh-agents.js'

export function routeManagedSkillsOnUpgrade(tree: Tree) {
  recordPackageInput(tree)
  refreshAgents(tree)
  installWorkspaceSkills(tree, { migratePublished: true })
  installWorkspaceWorkflow(tree)
  updateJson<{ scripts?: Record<string, string> }>(tree, 'package.json', (pkg) => ({
    ...pkg,
    scripts: { 'update-starter': 'letar-update-starter', ...pkg.scripts },
  }))
}

export function installSkillsOnUpgrade(tree: Tree) {
  recordPackageInput(tree)
  refreshAgents(tree)
  installWorkspaceSkills(tree)
}
