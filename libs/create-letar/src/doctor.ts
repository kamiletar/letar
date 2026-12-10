import { accessSync, constants, lstatSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import {
  checkBun,
  checkNode,
  commandVersion,
  plugin,
  validateArchive,
  validateName,
  validateParent,
  version,
} from './environment.js'

type Profile = 'minimal' | 'games'
type State = 'absent' | 'ready' | 'incomplete' | 'foreign' | 'inaccessible'

interface Check {
  id: string
  status: 'ok' | 'warning' | 'blocked'
  expected: string
  actual: string | null
  detail?: string | null
  nextStep?: string
}

interface PackageInfo {
  name?: string
  version?: string
  scripts?: Record<string, string>
  devDependencies?: Record<string, string>
  engines?: { bun?: string }
}

interface StarterManifest {
  schemaVersion?: number
  starterVersion?: string
  pluginPackage?: string
  pluginVersion?: string
}

const manifestPath = '.letar/starter.json'

function readJson<T>(path: string): { data?: T; error?: string } {
  try {
    if (!statSync(path).isFile()) { return { error: 'путь не является файлом' } }
    return { data: JSON.parse(readFileSync(path, 'utf8')) as T }
  } catch (error) {
    return { error: (error as NodeJS.ErrnoException).code ?? 'некорректный JSON' }
  }
}

function fileCheck(destination: string, path: string, nextStep: string): Check {
  const expected = 'доступный непустой файл'
  try {
    const absolute = join(destination, path)
    const file = statSync(absolute)
    if (file.isFile() && file.size > 0) {
      accessSync(absolute, constants.R_OK)
      return { id: path, status: 'ok', expected, actual: 'найден' }
    }
    return { id: path, status: 'blocked', expected, actual: 'пустой файл или другой тип пути', nextStep }
  } catch (error) {
    return { id: path, status: 'blocked', expected, actual: (error as NodeJS.ErrnoException).code ?? null, nextStep }
  }
}

function installedCheck(destination: string, name: string, expectedVersion?: string): Check {
  // Читаем JSON в самом workspace, чтобы не принять пакет из родительского node_modules.
  const { data, error } = readJson<PackageInfo>(join(destination, 'node_modules', name, 'package.json'))
  const actual = data?.name === name && typeof data.version === 'string' ? data.version : null
  const expected = expectedVersion ?? 'установленный пакет'
  const id = `installed:${name}`
  if (actual && (!expectedVersion || actual === expectedVersion)) { return { id, status: 'ok', expected, actual } }
  return { id, status: 'blocked', expected, actual, detail: error, nextStep: 'В каталоге проекта повтори bun install.' }
}

function inspectWorkspace(destination: string, options: { profile?: Profile; scope?: string; archive?: string }) {
  let profile = options.profile ?? 'minimal'
  const checks: Check[] = []
  let starterVersion: string | null = null
  let bunVersions: string[] | undefined
  let state: State = 'inaccessible'
  try {
    const target = lstatSync(destination, { throwIfNoEntry: false })
    if (!target) {
      state = 'absent'
      validateName(basename(destination), 'Имя workspace')
      validateName(options.scope ?? basename(destination), 'Scope')
      validateParent(destination)
      accessSync(dirname(destination), constants.W_OK)
      validateArchive(options.archive)
    } else if (!target.isDirectory() || !lstatSync(join(destination, manifestPath), { throwIfNoEntry: false })) {
      state = 'foreign'
      checks.push({
        id: 'target',
        status: 'blocked',
        expected: `свободный путь или workspace с ${manifestPath}`,
        actual: target.isSymbolicLink()
          ? 'ссылка'
          : target.isDirectory()
          ? 'каталог без манифеста'
          : 'путь занят файлом',
        nextStep: 'Для создания проекта выбери новый путь. Для диагностики укажи корень существующего Letar workspace.',
      })
    } else {
      state = 'incomplete'
      const { data: manifest, error } = readJson<StarterManifest>(join(destination, manifestPath))
      const validManifest = manifest?.schemaVersion === 1 && manifest.pluginPackage === plugin
        && typeof manifest.starterVersion === 'string' && manifest.starterVersion.length > 0
        && manifest.starterVersion === manifest.pluginVersion
      starterVersion = validManifest ? manifest.starterVersion! : null
      const { data: pkg, error: packageError } = readJson<PackageInfo>(join(destination, 'package.json'))
      const spec = pkg?.devDependencies?.[plugin]
      profile = pkg?.scripts?.['setup:games'] ? 'games' : 'minimal'
      const engine = pkg?.engines?.bun
      if (typeof engine === 'string' && /^\d+\.\d+\.\d+(?:\s*\|\|\s*\d+\.\d+\.\d+)*$/.test(engine)) {
        bunVersions = engine.split(/\s*\|\|\s*/)
      }
      if (!starterVersion) {
        checks.push({
          id: manifestPath,
          status: 'blocked',
          expected: `схема 1 и совпадающие версии стартера и ${plugin}`,
          actual: error ?? 'неподдерживаемая структура',
          nextStep: `Восстанови ${manifestPath} из рабочей копии проекта.`,
        })
      }
      if (typeof spec !== 'string' || !spec) {
        checks.push({
          id: 'package.json',
          status: 'blocked',
          expected: `devDependencies[${plugin}]`,
          actual: packageError ?? null,
          nextStep: 'Восстанови package.json из рабочей копии проекта.',
        })
      } else if (spec.startsWith('file:')) {
        const archivePath = spec.slice('file:'.length)
        checks.push(fileCheck(destination, archivePath, 'Восстанови локальный архив пресета из рабочей копии проекта.'))
      }
      const reinstall = 'В каталоге проекта повтори bun install.'
      checks.push(fileCheck(destination, 'bun.lock', `Восстанови bun.lock из Git, если он отслеживается. ${reinstall}`))
      for (const path of ['AGENTS.md', '.letar/AGENTS.base.md']) {
        checks.push(fileCheck(destination, path, `Восстанови ${path} из рабочей копии проекта.`))
      }
      checks.push(installedCheck(destination, plugin, starterVersion ?? undefined), installedCheck(destination, 'nx'))
      state = checks.some(({ status }) => status === 'blocked') ? 'incomplete' : 'ready'
      if (options.profile && options.profile !== profile) {
        checks.push({
          id: 'profile',
          status: 'blocked',
          expected: options.profile,
          actual: profile,
          nextStep: 'Повтори диагностику без --example или укажи каталог проекта с нужным профилем.',
        })
      }
    }
  } catch (error) {
    checks.push({
      id: 'target',
      status: 'blocked',
      expected: 'доступный путь',
      actual: error instanceof Error ? error.message : null,
      nextStep: 'Проверь путь и права доступа или выбери другой каталог.',
    })
  }
  return { state, profile, starterVersion, bunVersions, checks }
}

export function doctor(
  destination: string,
  options: { profile?: Profile; scope?: string; archive?: string; json?: boolean },
) {
  const { state, profile, starterVersion, bunVersions, checks: workspaceChecks } = inspectWorkspace(
    destination,
    options,
  )
  const node = checkNode()
  const bun = checkBun(bunVersions)
  const git = commandVersion('git', ['--version'])
  const checks: Check[] = [
    {
      id: 'node',
      status: node.ok ? 'ok' : 'blocked',
      expected: node.expected,
      actual: node.actual,
      nextStep: node.ok ? undefined : 'Переключи Node.js на совместимую версию.',
    },
    {
      id: 'bun',
      status: bun.ok ? 'ok' : 'blocked',
      expected: bun.expected,
      actual: bun.actual,
      detail: bun.error,
      nextStep: bun.ok ? undefined : 'Установи совместимую версию Bun и проверь bun --version.',
    },
    {
      id: 'git',
      status: git.actual ? 'ok' : 'warning',
      expected: 'Git в PATH',
      actual: git.actual,
      detail: git.error,
      nextStep: git.actual ? undefined : 'Установи Git для работы с репозиторием.',
    },
    ...workspaceChecks,
  ]
  if (profile === 'games' && state !== 'foreign' && state !== 'inaccessible') {
    const compose = commandVersion('docker', ['compose', 'version', '--short'])
    checks.push({
      id: 'docker-compose',
      status: compose.actual ? 'ok' : 'blocked',
      expected: 'команда docker compose',
      actual: compose.actual,
      detail: compose.error,
      nextStep: compose.actual ? undefined : 'Установи Docker с Compose и проверь docker compose version.',
    })
    if (compose.actual) {
      const docker = commandVersion('docker', ['info', '--format', '{{.ServerVersion}}'])
      checks.push({
        id: 'docker-daemon',
        status: docker.actual ? 'ok' : 'blocked',
        expected: 'доступный Docker Engine',
        actual: docker.actual,
        detail: docker.error,
        nextStep: docker.actual ? undefined : 'Запусти Docker и проверь docker info.',
      })
    }
  }
  const blocked = checks.find(({ status }) => status === 'blocked')
  const nextStep = blocked?.nextStep ?? (state === 'absent'
    ? 'Запусти create-letar с тем же путём и профилем.'
    : profile === 'games'
    ? 'При первом запуске выполни bun run setup:games, затем bun run dev.'
    : 'Запусти bun run dev.')
  const result = {
    schemaVersion: 1,
    cliVersion: version,
    destination,
    state,
    profile,
    starterVersion,
    ok: !blocked,
    checks,
    nextStep,
  }
  if (options.json) {
    process.stdout.write(`${JSON.stringify(result)}\n`)
  } else {
    const labels = {
      absent: 'целевой путь свободен',
      ready: 'workspace установлен',
      incomplete: 'установка workspace не завершена',
      foreign: 'путь занят',
      inaccessible: 'путь недоступен',
    }
    process.stdout.write(
      [
        `${destination} — ${labels[state]} (${profile}${starterVersion ? `, Letar Starter ${starterVersion}` : ''})`,
        ...checks.map(({ id, status, expected, actual, detail, nextStep }) =>
          `${
            status === 'ok' ? 'OK' : status === 'warning' ? 'ПРЕДУПРЕЖДЕНИЕ' : 'БЛОКИРУЕТ'
          } ${id}: требуется ${expected}, найдено ${actual ?? 'нет'}${detail ? ` (${detail})` : ''}${
            status !== 'ok' ? `. ${nextStep}` : ''
          }`
        ),
        `Следующий шаг: ${nextStep}`,
      ].join('\n') + '\n',
    )
  }
  process.exitCode = blocked ? 2 : 0
}
