import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, realpath } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repository = fileURLToPath(new URL('../..', import.meta.url))

export async function sha256(file) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) { hash.update(chunk) }
  return hash.digest('hex')
}

export async function privatePath(requested) {
  if (!requested) { throw new Error('Укажи путь в приватном каталоге.') }
  const absolute = resolve(requested)
  const parent = await realpath(dirname(absolute))
  const output = join(parent, basename(absolute))
  const local = relative(await realpath(repository), output).replaceAll('\\', '/')
  if (!isAbsolute(local) && !local.startsWith('../') && !local.startsWith('.claude/artifacts/')) {
    throw new Error('Закрытые артефакты и отчёты храни вне репозитория или в .claude/artifacts/.')
  }
  return output
}

export async function requireNewPath(path) {
  const existing = await lstat(path).catch((error) => {
    if (error.code !== 'ENOENT') { throw error }
  })
  if (existing) { throw new Error('Каталог назначения уже существует. Выбери новый путь.') }
}
