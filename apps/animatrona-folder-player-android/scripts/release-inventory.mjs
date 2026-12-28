import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Metro записывает абсолютные пути с разделителями машины сборки. */
export function moduleRoots(sources) {
  const roots = new Set()
  for (const source of sources) {
    const root = source.replaceAll('\\', '/').match(/^.*\bnode_modules\/(?:@[^/]+\/)?[^/]+/)?.[0]
    if (root) { roots.add(root) }
  }
  return [...roots]
}

/** Учитываем только секцию package модели Android Lint. В compile есть лишние зависимости. */
export function verifyComponents(model, packages, notices) {
  const section = model.match(/<package\b[^>]*>([\s\S]*?)<\/package>/)?.[1] ?? ''
  const android = new Set([...section.matchAll(/<dependency\b[^>]*\bname="([^"]+)"/g)].map((m) => m[1]))
  if (!android.size || !packages.length) { throw Error('Пустой состав Android или Metro') }
  const known = new Set(notices.filter((item) => item.text?.trim()).flatMap((item) => item.android ?? []))
  for (const name of [':@@:exoplayer-sync::release', ':@@:exoplayer-ass::release']) { android.delete(name) }
  const changes = [...android].filter((id) => !known.has(id))
  for (const id of known) { if (!android.has(id)) { changes.push('удалён ' + id) } }
  for (const { name, version } of packages) {
    if (!notices.some((item) => item.name === name && item.version === version && item.text?.trim())) {
      changes.push(name + '@' + version)
    }
  }
  if (changes.length) { throw Error('Проверить уведомления компонентов: ' + changes.join(', ')) }
  return { android: android.size, metro: packages.length }
}

export function verifyReleaseInventory(build) {
  const read = (path) => readFileSync(path, 'utf8')
  const map = JSON.parse(read(join(build, 'generated/sourcemaps/react/release/index.android.bundle.map')))
  const packages = moduleRoots(map.sources).map((root) => JSON.parse(read(join(root, 'package.json'))))
  const model = read(
    join(
      build,
      'intermediates/lint_vital_report_lint_model/release/generateReleaseLintVitalReportModel/release-artifact-dependencies.xml',
    ),
  )
  const notices = JSON.parse(read(join(import.meta.dirname, '../src/notices.json')))
  return verifyComponents(model, packages, notices)
}
