import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const day = 86_400_000

function isVersion(value: unknown): value is string {
  return typeof value === 'string' && /^(0|[1-9]\d{0,14})(\.(0|[1-9]\d{0,14})){2}$/.test(value)
}

async function latestVersion(): Promise<unknown> {
  const response = await fetch('https://registry.npmjs.org/@letar%2fnx/latest', {
    signal: AbortSignal.timeout(3000),
    redirect: 'error',
  })
  if (!response.ok) { return }
  const data = await response.json() as { version?: unknown }
  return data.version
}

export async function checkUpdate(root: string, lookup = latestVersion, now = Date.now()) {
  try {
    const current: unknown = JSON.parse(readFileSync(join(root, '.letar/starter.json'), 'utf8')).starterVersion
    if (!isVersion(current)) { return }
    // План Nx может оставаться в Git и после финализации обновления.
    if (existsSync(join(root, 'migrations.json'))) {
      const plugin = join(root, 'node_modules/@letar/nx/package.json')
      if (JSON.parse(readFileSync(plugin, 'utf8')).version !== current) { return }
    }

    const directory = join(root, '.nx')
    const cache = join(directory, 'letar-update-' + current)
    mkdirSync(directory, { recursive: true })
    if (existsSync(cache)) {
      const until = Number(readFileSync(cache, 'utf8'))
      if (until > now && until <= now + 7 * day) { return }
    }

    // До запроса откладываем повтор при сбое сети или запуске соседней сессии.
    writeFileSync(cache, String(now + day))
    const next = await lookup()
    if (!isVersion(next)) { return }
    writeFileSync(cache, String(now + 7 * day))
    const installed = current.split('.').map(Number)
    const available = next.split('.').map(Number)
    const index = available.findIndex((part, i) => part !== installed[i])
    if (index >= 0 && available[index] > installed[index]) {
      return 'Доступно обновление Letar Starter ' + current + ' → ' + next
    }
  } catch {
    // Проверка необязательна даже при недоступном реестре или каталоге кэша.
    return
  }
}

if (import.meta.main) {
  const message = await checkUpdate(process.cwd())
  if (message) { process.stdout.write(message + '\n') }
}
