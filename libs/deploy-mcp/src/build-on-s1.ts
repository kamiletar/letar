/**
 * Обе декларации читаются из одной ревизии без кэша импортов долгоживущего MCP.
 * Архивный список проверяется только на корректность формата. Ошибка чтения
 * или разбора не должна превращаться в разрешение на деплой без E2E.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * Файл, из которого процесс получил `@letar/infra-config` (workspace-симлинк ведёт в
 * `libs/infra-config/src/index.ts`). Путь от расположения этого модуля, а не от `REPO_ROOT`:
 * читается тот же файл, что импортирован, даже если процесс запущен не из корня репозитория.
 */
export const INFRA_CONFIG_SOURCE = fileURLToPath(new URL('../../infra-config/src/index.ts', import.meta.url))

/** Допустимое имя приложения — то же ограничение, что у аргумента `app` в `deploy_app`. */
const APP_NAME = /^[a-z0-9-]+$/

/**
 * Токены внутри `[ ... ]`: пробелы, комментарии, запятая, строка в кавычках без escape-символов
 * либо закрывающая скобка. Любой другой символ (идентификатор, `...spread`, шаблонная строка,
 * вложенный вызов) — не литерал, и разбор отказывает, а не гадает. Флаг `y` — каждый токен обязан
 * начинаться ровно там, где закончился предыдущий, пропусков «мусора» между ними нет.
 */
const ARRAY_TOKEN = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|,|'([^'\\\n]*)'|"([^"\\\n]*)"|(\])/gy

/**
 * Достаёт строковые элементы из `export const <name>[: тип] = [ 'a', 'b' ]` в исходнике TS.
 * Бросает, если объявление не найдено или массив не является литералом строк допустимых имён.
 */
export function parseStringArrayConst(source: string, name: string): string[] {
  if (!/^\w+$/.test(name)) {
    throw new Error(`недопустимое имя константы "${name}"`)
  }
  const declaration = source.match(new RegExp(`export\\s+const\\s+${name}\\s*(?::[^=]+)?=\\s*\\[`))
  if (declaration?.index === undefined) {
    throw new Error(`объявление "export const ${name} = [...]" не найдено`)
  }

  const start = declaration.index + declaration[0].length
  const items: string[] = []
  let consumed = start
  for (const token of source.slice(start).matchAll(ARRAY_TOKEN)) {
    consumed = start + token.index + token[0].length
    if (token[3] !== undefined) {
      return items
    }
    const value = token[1] ?? token[2]
    if (value !== undefined) {
      if (!APP_NAME.test(value)) {
        throw new Error(`${name}: "${value}" не похоже на имя приложения (ожидается [a-z0-9-]+)`)
      }
      items.push(value)
    }
  }

  const snippet = source.slice(consumed, consumed + 40).replace(/\s+/g, ' ')
  throw new Error(
    `${name} записан не литералом строк (или не закрыт) — разбор остановился на «${snippet}». `
      + "Массив должен оставаться литералом: ['app-a', 'app-b'], без spread и вычислений.",
  )
}

/** Списки `libs/infra-config`, от которых зависит production-деплой (формат и e2e-гейт). */
export interface DeployLists {
  /** `BUILD_ON_S1_APPS` — архивный список, не участвует в маршрутизации. */
  buildOnS1Apps: string[]
  /** `E2E_GATED_APPS` — приложения с fail-closed e2e-гейтом. */
  e2eGatedApps: string[]
}

/**
 * Читает актуальные списки из файла (при каждом вызове — без кеша). Файл читается один раз; бросает,
 * если он недоступен или хотя бы один из двух списков не разобрался.
 */
export function readDeployLists(path: string = INFRA_CONFIG_SOURCE): DeployLists {
  let source: string
  try {
    source = readFileSync(path, 'utf8')
  } catch (err) {
    throw new Error(`не удалось прочитать ${path}: ${err instanceof Error ? err.message : String(err)}`, { cause: err })
  }
  return parseDeployLists(source)
}

/** Извлекает оба списка из текста одной ревизии. */
export function parseDeployLists(source: string): DeployLists {
  return {
    buildOnS1Apps: parseStringArrayConst(source, 'BUILD_ON_S1_APPS'),
    e2eGatedApps: parseStringArrayConst(source, 'E2E_GATED_APPS'),
  }
}
