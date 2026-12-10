import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'

export const plugin = '@letar/nx'
export const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string
}
export const { eslint, typescript, node, bun, bunCompatible } = JSON.parse(
  readFileSync(new URL('./compatibility.json', import.meta.url), 'utf8'),
) as { eslint: string; typescript: string; node: string; bun: string; bunCompatible: string[] }

export function validateName(value: string, label: string): void {
  if (
    !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value)
    || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(value)
    || value.length > 193
  ) {
    throw new Error(`${label} должно быть именем в kebab-case, до 193 символов, без зарезервированных имён Windows.`)
  }
}

export function validateParent(destination: string): void {
  const parent = dirname(destination)
  if (!lstatSync(parent, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`Родительский каталог должен существовать: ${parent}`)
  }
  // create-nx-workspace передаёт рабочий каталог вложенной shell-команде.
  if (/["`$%!\r\n]/.test(parent) || (process.platform !== 'win32' && parent.includes('\\'))) {
    throw new Error('Выбери родительский каталог без кавычек и служебных символов командной оболочки.')
  }
}

export function validateArchive(archive?: string): void {
  if (archive && (!archive.endsWith('.tgz') || !lstatSync(archive, { throwIfNoEntry: false })?.isFile())) {
    throw new Error(`Укажи существующий tarball .tgz: ${archive}`)
  }
}

export function commandVersion(command: string, args: string[]) {
  try {
    const actual = execFileSync(command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
      windowsHide: true,
    }).trim()
    return { actual: actual || null, error: actual ? null : 'нет вывода' }
  } catch (error) {
    const { code, status } = error as NodeJS.ErrnoException & { status?: number }
    return { actual: null, error: code ?? `код выхода ${status ?? 'неизвестен'}` }
  }
}

export function checkNode() {
  const actual = process.versions.node
  const [major, minor, patch] = actual.split('.').map(Number)
  const [requiredMajor, requiredMinor, requiredPatch] = node.split('.').map(Number)
  return {
    actual,
    expected: `>=${node} <${requiredMajor + 1}`,
    ok: major === requiredMajor && (minor > requiredMinor || (minor === requiredMinor && patch >= requiredPatch)),
  }
}

export function checkBun(compatible = bunCompatible) {
  const { actual, error } = commandVersion('bun', ['--version'])
  return { actual, expected: compatible.join(' || '), error, ok: actual !== null && compatible.includes(actual) }
}

export function checkPrerequisites(): void {
  const nodeCheck = checkNode()
  if (!nodeCheck.ok) {
    throw new Error(
      `Найдена Node.js ${nodeCheck.actual}. Требуется Node.js ${nodeCheck.expected}. Переключись и повтори команду.`,
    )
  }
  const bunCheck = checkBun()
  if (!bunCheck.actual) {
    throw new Error(
      `Не удалось проверить Bun (${bunCheck.error}). Установи Bun ${bun}, добавь его в PATH и повтори команду.`,
    )
  }
  if (!bunCheck.ok) {
    throw new Error(
      `Найдена версия Bun ${bunCheck.actual}. Требуется Bun ${bunCheck.expected}. Проверь bun --version и повтори команду.`,
    )
  }
}
