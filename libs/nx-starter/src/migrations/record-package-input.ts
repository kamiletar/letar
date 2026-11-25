import { readJson, type Tree, writeJson } from '@nx/devkit'
import {
  assertTargetInstalled,
  configStep,
  managedFile,
  readStarter,
  recordStep,
  targetVersion,
} from '../upgrade/manifest.js'

const packageInput = '{workspaceRoot}/package.json'
const lockInput = '{workspaceRoot}/bun.lock'

function readSharedInputs(tree: Tree) {
  const path = 'nx.json'
  const config = readJson<{ namedInputs?: Record<string, unknown> }>(tree, path)
  const inputs = config?.namedInputs?.shared
  if (
    !Array.isArray(inputs) || !inputs.every((input) => typeof input === 'string') || !inputs.includes(lockInput)
    || inputs.includes('!' + packageInput)
  ) {
    throw new Error(
      `Конфликт nx.json: namedInputs.shared должен быть массивом строк с "${lockInput}". Удали исключение для package.json, если оно есть, и добавь в этот массив "${packageInput}", затем повтори команду Nx.`,
    )
  }
  return { config, inputs }
}

export function hasPackageInput(tree: Tree) {
  return readSharedInputs(tree).inputs.includes(packageInput)
}

export function recordPackageInput(tree: Tree) {
  const manifest = readStarter(tree)
  if (manifest.starterVersion === targetVersion || manifest.completedMigrations.includes(configStep)) { return }
  assertTargetInstalled(tree)
  const path = 'nx.json'
  const entry = managedFile(manifest, path, 'merge')
  const { config, inputs } = readSharedInputs(tree)
  if (!inputs.includes(packageInput)) {
    writeJson(tree, path, { ...config, namedInputs: { ...config.namedInputs, shared: [...inputs, packageInput] } })
  }
  recordStep(tree, manifest, entry, configStep)
}
