import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

export function checkArchiveListing(pack, selected, version) {
  if (pack?.name !== selected.name || pack?.version !== version || !Array.isArray(pack?.files)) {
    throw new Error('Манифест npm-архива не совпадает с выбранным релизом.')
  }
  const files = pack.files.map((file) => file.path)
  const templates = new Set(selected.archiveTemplates ?? [])
  if (
    files.some((file) =>
      typeof file !== 'string' || path.isAbsolute(file) || /[\\\0\r\n]/.test(file)
      || file.split('/').some((segment) =>
        ['..', '.git', '.npmrc', 'node_modules'].includes(segment)
        || !templates.has(file) && /^\.env(?:\.|$)|\.(?:pem|key|p12|dump|sqlite|tgz)$/i.test(segment)
      )
    )
  ) { throw new Error('В npm-архив попал служебный файл, вложенный архив или секретный формат.') }
  const required = ['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md', ...(selected.requiredArchiveFiles ?? [])]
  const missing = required.filter((file) => !files.includes(file))
  if (missing.length) { throw new Error('В npm-архиве отсутствуют обязательные файлы: ' + missing.join(', ')) }
}

export function packReleaseArchive(dist, selected, version) {
  const directory = fs.mkdtempSync(path.join(process.env.RUNNER_TEMP || tmpdir(), 'letar-npm-'))
  const command = process.platform === 'win32' ? 'cmd.exe' : 'npm'
  const args = process.platform === 'win32' ? ['/d', '/c', 'npm pack --json --ignore-scripts'] : [
    'pack',
    '--json',
    '--ignore-scripts',
  ]
  const result = spawnSync(command, args, {
    cwd: dist,
    env: { ...process.env, NPM_CONFIG_PACK_DESTINATION: directory },
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  })
  if (result.status !== 0) {
    throw new Error(
      'npm pack завершился ошибкой: ' + (result.stderr ?? result.error?.message),
    )
  }
  const [pack] = JSON.parse(result.stdout)
  checkArchiveListing(pack, selected, version)
  if (typeof pack.filename !== 'string' || !/^[a-z0-9][a-z0-9.-]+\.tgz$/.test(pack.filename)) {
    throw new Error('npm pack вернул некорректное имя архива.')
  }
  const archive = path.join(directory, pack.filename)
  const sha256 = createHash('sha256').update(fs.readFileSync(archive)).digest('hex')
  return { archive, name: pack.filename, sha256 }
}

export function sameVersionPrerequisite(packages, selected, readVersion) {
  for (const [index, dependent] of packages.entries()) {
    const tag = dependent.requiresSameVersion
    if (!tag || (dependent.tag !== selected.tag && tag !== selected.tag)) { continue }
    const prerequisite = packages.slice(0, index).find((candidate) => candidate.tag === tag)
    if (!prerequisite) { throw new Error('В реестре нарушен порядок публикации ' + dependent.tag) }
    if (readVersion(dependent) !== readVersion(prerequisite)) {
      throw new Error('Версии ' + dependent.name + ' и ' + prerequisite.name + ' должны совпадать.')
    }
    if (dependent.tag === selected.tag) { return prerequisite }
  }
  return undefined
}
