import { getProjects, joinPathFragments, readJson, type Tree, writeJson } from '@nx/devkit'

interface PackageManifest {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  optionalDependencies?: Record<string, string>
}

export function updateFormsPin(tree: Tree) {
  const manifests = new Set(['package.json'])
  for (const { root } of getProjects(tree).values()) {
    manifests.add(joinPathFragments(root, 'package.json'))
  }
  for (const path of manifests) {
    if (!tree.exists(path)) { continue }
    const pkg = readJson<PackageManifest>(tree, path)
    const sections = [pkg.dependencies, pkg.devDependencies, pkg.optionalDependencies]
    if (!sections.some((section) => section?.['@letar/forms'] === '3.1.1')) { continue }
    for (const section of sections) {
      if (section?.['@letar/forms'] === '3.1.1') { section['@letar/forms'] = '3.2.1' }
      if (section?.['@letar/forms-core'] === '0.31.0') { section['@letar/forms-core'] = '0.33.0' }
    }
    writeJson(tree, path, pkg)
  }
}
