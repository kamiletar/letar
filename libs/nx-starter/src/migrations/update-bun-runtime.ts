import { readJson, type Tree, writeJson } from '@nx/devkit'

interface PackageManifest {
  packageManager?: string
  engines?: Record<string, string>
}

export function updateBunRuntime(tree: Tree) {
  const path = 'package.json'
  if (!tree.exists(path)) { return }
  const pkg = readJson<PackageManifest>(tree, path)
  const usesDefaultPackageManager = pkg.packageManager === 'bun@1.4.4'
  const usesDefaultEngine = pkg.engines?.bun === '1.4.4 || 1.4.5'
  if (!usesDefaultPackageManager && !usesDefaultEngine) { return }
  if (usesDefaultPackageManager) { pkg.packageManager = 'bun@1.5.0' }
  if (usesDefaultEngine) {
    pkg.engines = { ...pkg.engines, bun: '1.4.4 || 1.4.5 || 1.5.0' }
  }
  writeJson(tree, path, pkg)
}
