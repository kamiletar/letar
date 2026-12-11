import type { Tree } from '@nx/devkit'
import { installWorkspaceSkills } from '../generators/skills/generator.js'
import { recordPackageInput } from './record-package-input.js'
import { refreshAgents } from './refresh-agents.js'

export function routeManagedSkillsOnUpgrade(tree: Tree) {
  recordPackageInput(tree)
  refreshAgents(tree)
  installWorkspaceSkills(tree, { migratePublished: true })
}

export function installSkillsOnUpgrade(tree: Tree) {
  recordPackageInput(tree)
  refreshAgents(tree)
  installWorkspaceSkills(tree)
}
