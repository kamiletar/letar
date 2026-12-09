import type { Tree } from '@nx/devkit'
import { readFileSync } from 'node:fs'
import {
  agentsPath,
  agentsStep,
  assertTargetInstalled,
  configStep,
  managedFile,
  readStarter,
  recordStep,
  sha256,
  targetVersion,
} from '../upgrade/manifest.js'

export function targetAgents() {
  return readFileSync(new URL('../agents/base.md', import.meta.url))
}

export function normalizeLines(content: Buffer) {
  return Buffer.from(content.toString('utf8').replaceAll('\r\n', '\n'))
}

export function refreshAgents(tree: Tree) {
  const manifest = readStarter(tree)
  if (manifest.starterVersion === targetVersion) { return }
  if (!manifest.completedMigrations.includes(configStep)) {
    throw new Error(`Сначала выполни миграцию ${configStep} из migrations.json.`)
  }
  assertTargetInstalled(tree)
  const entry = managedFile(manifest, agentsPath, 'replace-if-unmodified')
  const current = tree.read(agentsPath)
  const target = targetAgents()
  const matchesTarget = current?.equals(target) || current && normalizeLines(current).equals(normalizeLines(target))
  if (matchesTarget && manifest.completedMigrations.includes(agentsStep)) { return }
  const normalized = current && normalizeLines(current)
  const matchesBaseline = normalized && [
    sha256(normalized),
    sha256(Buffer.from(normalized.toString().replaceAll('\n', '\r\n'))),
  ].includes(entry.sha256)
  if (!matchesTarget && !matchesBaseline) {
    throw new Error(
      `Конфликт ${agentsPath}. Сравни файл командой git diff --no-index -- ${agentsPath} node_modules/@letar/nx/agents/base.md. Перенеси свои дополнения в AGENTS.md или AGENTS.local.md и скопируй снимок из установленного пакета либо восстанови исходный снимок из Git. Затем повтори nx migrate --run-migrations.`,
    )
  }
  if (!matchesTarget) { tree.write(agentsPath, target) }
  recordStep(tree, manifest, entry, agentsStep)
}
