import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { parseLock } from './check-lock-workspace-versions.mjs'

const app = 'apps/domain-auction'

function requireSha(sha) {
  if (!/^[a-f0-9]{40}$/.test(sha)) {
    throw new Error('Укажите полный SHA приложения из заявки на выпуск')
  }
}

export function verifyRelease({ sha, pin, manifest, workspace }) {
  requireSha(sha)
  if (pin !== sha) {
    throw new Error(`gitlink EXDN в main Letar: ${pin ?? 'отсутствует'}, в заявке: ${sha}`)
  }
  if (!manifest.version || workspace?.version !== manifest.version) {
    throw new Error(`bun.lock: ${workspace?.version ?? 'нет EXDN'}, приложение: ${manifest.version}`)
  }
  return manifest.version
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).trim()
}

function checkPublished(sha) {
  requireSha(sha)
  // Читаем именно опубликованную main. Локальная main и рабочая ветка могут расходиться с ней.
  const [main] = git('ls-remote', '--exit-code', 'origin', 'refs/heads/main').split(/\s+/)
  const pin = git('ls-tree', main, app).match(/^160000 commit ([a-f0-9]{40})\t/)?.[1]
  const workspace = parseLock(git('show', `${main}:bun.lock`)).workspaces[app]
  const manifest = JSON.parse(git('-C', app, 'show', `${sha}:package.json`))
  const version = verifyRelease({ sha, pin, workspace, manifest })
  console.log(`EXDN ${version} (${sha}) подтверждён в main Letar ${main}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    checkPublished(process.argv[2])
  } catch (error) {
    console.error('Выпуск EXDN остановлен.', error.message)
    process.exitCode = 1
  }
}
