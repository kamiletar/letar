import { readJson, type Tree, writeJson } from '@nx/devkit'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import release from '../compatibility/compatibility.json' with { type: 'json' }

export const manifestPath = '.letar/starter.json'
export const agentsPath = '.letar/AGENTS.base.md'
export const packageName = '@letar/nx'
export const targetVersion = release.pluginVersion
export const [configStep, agentsStep] = release.upgrade.steps
export const targetCompatibility = { [packageName]: targetVersion, ...release.dependencies }

interface ManagedFile {
  path: string
  strategy: 'merge' | 'replace-if-unmodified'
  sha256: string
}

interface StarterManifest {
  schemaVersion: 1
  starterVersion: string
  pluginPackage: typeof packageName
  pluginVersion: string
  completedMigrations: string[]
  managedFiles: ManagedFile[]
  compatibility: Record<string, string>
}

export function sha256(content: Buffer) {
  return createHash('sha256').update(content).digest('hex')
}

export function readStarter(tree: Tree) {
  if (!tree.exists(manifestPath)) {
    throw new Error(`Не найден ${manifestPath}. Команда предназначена для workspace из стартера Letar.`)
  }
  const manifest = readJson<StarterManifest>(tree, manifestPath)
  if (
    manifest?.schemaVersion !== 1 || manifest.pluginPackage !== packageName
    || manifest.pluginVersion !== manifest.starterVersion
    || !Array.isArray(manifest.completedMigrations)
    || !manifest.completedMigrations.every((step) => typeof step === 'string')
    || !Array.isArray(manifest.managedFiles)
  ) {
    throw new Error(`Неподдерживаемая структура ${manifestPath}. Сверь файл с последним рабочим коммитом.`)
  }
  if (
    manifest.starterVersion !== targetVersion
    && !release.upgrade.from.some(({ version }) => version === manifest.starterVersion)
  ) {
    throw new Error(
      `Переход ${manifest.starterVersion} → ${targetVersion} не поддерживается. Исходные версии: ${
        release.upgrade.from.map(({ version }) => version).join(', ')
      }.`,
    )
  }
  return manifest
}

export function managedFile(manifest: StarterManifest, path: string, strategy: ManagedFile['strategy']) {
  const entries = manifest.managedFiles.filter((file) => file?.path === path)
  const [entry] = entries
  if (entries.length !== 1 || entry.strategy !== strategy || !/^[a-f0-9]{64}$/.test(entry.sha256)) {
    throw new Error(`В ${manifestPath} отсутствует корректная запись для ${path}. Восстанови её из Git.`)
  }
  return entry
}

export function assertTargetInstalled(tree: Tree) {
  const requireWorkspace = createRequire(join(tree.root, 'package.json'))
  const nxVersion = requireWorkspace('nx/package.json').version
  const pluginVersion = requireWorkspace(`${packageName}/package.json`).version
  const [major, minor, patch] = process.versions.node.split('.').map(Number)
  if (
    major !== 24 || minor < 22 || (minor === 22 && patch < 1) || nxVersion !== release.dependencies.nx
    || pluginVersion !== targetVersion
  ) {
    throw new Error(
      `Для перехода требуются Node ${release.upgrade.node}, Nx ${release.dependencies.nx} и ${packageName} ${targetVersion}. Сейчас Node ${process.versions.node}, Nx ${nxVersion}, ${packageName} ${pluginVersion}. Сверь package.json и выполни bun install.`,
    )
  }
}

export function recordStep(tree: Tree, manifest: StarterManifest, file: ManagedFile, step: string) {
  file.sha256 = sha256(tree.read(file.path)!)
  if (!manifest.completedMigrations.includes(step)) { manifest.completedMigrations.push(step) }
  writeJson(tree, manifestPath, manifest)
}
