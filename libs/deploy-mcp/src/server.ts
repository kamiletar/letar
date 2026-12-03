/**
 * MCP-сервер deploy-mcp — структурированный слой над REST API dashboard-agent.
 *
 * Даёт агентам (в первую очередь BlackCove) деплой через инструменты вместо сырого
 * SSH + парсинга stdout. Вся деплой-логика остаётся в deploy-affected.sh и
 * dashboard-agent — здесь только тонкие HTTP-обёртки через SSH-туннель.
 *
 * Фаза 1: deploy_app, deploy_status, deploy_cancel, git_status, list_servers, agent_health.
 * Фаза 2 (Сессия D): run_e2e, e2e_status + e2e-gate в deploy_app(production).
 * Фаза 3 (§18.8.1 PLAN-INFRA): deploy_infra — деплой infra/<service> (Traefik, acme-dns, ...).
 */

import {
  BUILD_ON_S1_APPS,
  type DeployTarget,
  E2E_GATED_APPS,
  type InfraServer,
  resolveDeployServer,
  SERVER_APPS,
  SERVERS,
} from '@letar/infra-config'
import { errorText, pretty, text } from '@letar/mcp-server-kit'
import { McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { type DeployLists, parseDeployLists, readDeployLists } from './build-on-s1.js'
import { agentRequest, type AgentResponse } from './client.js'
import { changedPathsSince, infraConfigAtRevision, isAffectedSince, originMainSha } from './config.js'
import { CONTEXT_MAX, renderDeployStatusBody } from './log-tools.js'

// 's3' отвергается явно: настоящий s3 — хранилище без dashboard-agent, а роль staging с 2026-09-19 — s1.
const serverEnum = z.enum(['s1', 's2'], {
  error: 'server: допустимы s1 (staging) и s2 (прод). s3 — хранилище без dashboard-agent, staging теперь на s1',
})
const E2E_GATE_MAX_AGE_MS = 24 * 60 * 60 * 1000

// Белый список аргументов сида. Те же значения — в apps/dashboard-agent/src/lib/seed-args.ts и в
// deploy-affected.sh (`--seed-arg`): агент собирается образом без монорепо, общего модуля нет.
const SEED_ARGS_ALLOWED = ['--sync-texts', '--dry-run'] as const

/** Массивы строк равны как последовательности; отсутствующее значение не равно ничему. */
function sameStrings(a: readonly string[] | undefined, b: readonly string[]): boolean {
  return Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i])
}

/** Форма ответа `/api/e2e/status` — то же поле, что читает e2e-гейт в deploy_app(production). */
interface E2eStatusResponse {
  lastStatus: {
    commitSha: string
    passed: boolean
    timestamp: string
    /**
     * true — статус записан прогоном с `grep`/`project` (неполный набор). dashboard-agent с
     * 0.18.4 пишет такие статусы только как `passed: false`; поля нет в файлах, записанных раньше,
     * — отсутствие читается как полный прогон.
     */
    filtered?: boolean
    grep?: string
    project?: string
  } | null
}

/** Результат оценки e2e-гейта: причины (человекочитаемые) + решение блокировать или нет. */
interface E2eGateResult {
  /** true при хотя бы одной причине — деплой должен отказать (гейт всегда fail-closed). */
  blocked: boolean
  /** Причины без ведущего «⚠️»/форматирования — вызывающий код сам решает, как их показать. */
  reasons: string[]
  /**
   * Как расшифровать сравнение: какие именно SHA сверялись и откуда они взяты. Есть только когда
   * есть причины (иначе не нужен), показывается вместе с ними.
   */
  hint?: string[]
}

/** Сколько путей из `git diff --name-only` показывать в подсказке (остальное — счётчиком). */
const HINT_MAX_PATHS = 8

/**
 * Строки-подсказка «что с чем сравнивалось» для отказа гейта. Найдено 2026-09-19: текст «e2e на X,
 * а деплоится Y» не говорит, откуда взят Y, и его принимали за локальный HEAD общего чекаута.
 * Это не так — Y всегда `origin/main` после `git fetch`; подсказка называет источник явно.
 */
function comparisonHint(
  app: string,
  e2eSha: string,
  targetSha: string | null,
  getChangedPaths: (sinceSha: string) => string[],
): string[] {
  const lines = [
    'Что сравнивалось:',
    `- e2e-прогон: ${e2eSha} — lastStatus из .last-e2e-status/${app}.json на s1 (посмотреть: e2e_status({ app: "${app}" }))`,
  ]
  if (targetSha === null) {
    lines.push('- цель деплоя: SHA не определён (см. причины выше)')
    return lines
  }
  lines.push(
    `- цель деплоя: ${targetSha} — origin/main чекаута deploy-mcp после git fetch, то есть то, что подтянет git pull на сервере; `
      + 'локальный HEAD и непушнутые локальные коммиты в сравнении НЕ участвуют',
  )
  if (e2eSha !== targetSha) {
    try {
      const paths = getChangedPaths(e2eSha)
      const shown = paths.slice(0, HINT_MAX_PATHS).join(', ')
      const rest = paths.length > HINT_MAX_PATHS ? ` … и ещё ${paths.length - HINT_MAX_PATHS}` : ''
      lines.push(`- изменилось между ними: ${paths.length} файл(ов)${paths.length > 0 ? `: ${shown}${rest}` : ''}`)
    } catch {
      lines.push('- изменённые файлы определить не удалось (нет e2e-коммита в локальном клоне?)')
    }
    lines.push(
      `- проверить руками: git diff --stat ${e2eSha.slice(0, 7)}..${
        targetSha.slice(0, 7)
      } -- apps/${app} apps/${app}-e2e libs`,
    )
  }
  return lines
}

/**
 * Оценивает e2e-гейт перед production-деплоем (PLAN.md §18 Сессия D, PLAN-INFRA.md §18.7):
 * читает `.last-e2e-status/<app>.json` на s1 через dashboard-agent и собирает причины
 * (несвежий/проваленный/отсутствующий прогон, коммит не совпадает, инфраструктурная ошибка).
 *
 * Вызывается только для приложений из `E2E_GATED_APPS` (`@letar/infra-config`) — вызывающий код
 * (`deploy_app`) пропускает эту функцию целиком для остальных, у них нет staging-e2e инфры и
 * причины были бы чистым шумом (см. §126 PLAN-INFRA-4.md). Гейт всегда fail-closed: любая причина
 * блокирует деплой (`blocked: true`; PLAN-INFRA.md §18.7, инцидент archetest 2026-07-28). До
 * 2026-09-22 существовал отдельный warn-only режим для части gated-приложений (только
 * предупреждал, не блокировал) — владелец снял его как постоянное состояние: «всё, что деплоится
 * на прод, должно перед этим проходить e2e», см. комментарий у `E2E_GATED_APPS` в infra-config.
 *
 * Коммит e2e-прогона может расходиться с `origin/main` (несвязанные посторонние коммиты
 * прилетают в main постоянно — это нормальный режим монорепо, не аномалия) — тогда сверка
 * идёт не буквальным SHA, а замыканием зависимостей приложения через `isAffectedSince`
 * (PLAN-INFRA.md §51): если ни само приложение, ни его `libs/*`-зависимости, ни корневые
 * файлы деплоя не менялись с прогона — гейт не сбрасывается посторонним коммитом.
 *
 * Зависимости (`fetchStatus`/`getHeadSha`/`isAffectedSince`) инжектируются — позволяет
 * тестировать логику гейта без реального SSH-туннеля/git/nx (см. `server.spec.ts`).
 */
export async function evaluateE2eGate(
  app: string,
  fetchStatus: (app: string) => Promise<AgentResponse<E2eStatusResponse>> = (a) =>
    agentRequest<E2eStatusResponse>('s1', { path: `/api/e2e/status?app=${encodeURIComponent(a)}`, timeoutMs: 10000 }),
  getHeadSha: () => string = originMainSha,
  isAppAffectedSince: (app: string, sinceSha: string) => boolean = isAffectedSince,
  getChangedPaths: (sinceSha: string) => string[] = changedPathsSince,
): Promise<E2eGateResult> {
  const reasons: string[] = []
  let compared: { e2eSha: string; targetSha: string | null } | null = null
  try {
    const res = await fetchStatus(app)
    if (!res.success) {
      reasons.push(`не удалось получить статус e2e на s1 (${res.error ?? 'нет данных'})`)
      return { blocked: true, reasons }
    }
    const last = res.data?.lastStatus ?? null
    if (!last) {
      reasons.push(`для ${app} ещё ни разу не прогонялся e2e на staging — нет данных для сверки`)
      return { blocked: true, reasons }
    }
    // Фильтрованный прогон (grep/project) проверил не весь набор — зелёным для гейта не считается
    // (инцидент domwellbes 2026-09-23: точечный прогон одного теста записал passed:true).
    // dashboard-agent такой статус больше не пишет; проверка здесь — вторая линия на случай
    // старого агента или другого писателя файла.
    const filterNote = last.filtered
      ? ` (фильтрованный прогон: ${
        [last.project ? `project=${last.project}` : '', last.grep ? `grep=${last.grep}` : ''].filter(Boolean).join(', ')
        || 'фильтры не указаны'
      })`
      : ''
    if (!last.passed) {
      reasons.push(
        `последний e2e для ${app} (коммит ${last.commitSha.slice(0, 7)}, ${last.timestamp}) УПАЛ${filterNote}`,
      )
    } else if (last.filtered) {
      reasons.push(
        `статус e2e для ${app} записан фильтрованным прогоном${filterNote} — для прод-деплоя нужен полный `
          + 'run_e2e без grep и project',
      )
    }
    compared = { e2eSha: last.commitSha, targetSha: null }
    try {
      const head = getHeadSha()
      compared.targetSha = head
      if (last.commitSha !== head) {
        let affected: boolean
        try {
          affected = isAppAffectedSince(app, last.commitSha)
        } catch (err) {
          // Не удалось посчитать nx affected (неглубокий клон, отсутствующий sinceSha и т.п.) —
          // fail-closed: считаем приложение затронутым, как и раньше при буквальном сравнении SHA.
          affected = true
          reasons.push(
            `не удалось проверить nx affected между ${last.commitSha.slice(0, 7)} и ${head.slice(0, 7)} `
              + `(${err instanceof Error ? err.message : String(err)}) — считаю приложение затронутым`,
          )
        }
        if (affected) {
          reasons.push(
            `e2e прогонялся на ${last.commitSha.slice(0, 7)}, а деплоится ${head.slice(0, 7)} — `
              + `код приложения (или его зависимостей) изменился с прогона`,
          )
        }
      }
    } catch {
      // Не удалось определить локальный HEAD — повод отказать (fail-closed): мы не можем
      // подтвердить, что прошедший e2e относится к тому же коду, что сейчас деплоится.
      reasons.push('не удалось определить локальный HEAD для сверки коммита e2e-прогона')
    }
    const ageMs = Date.now() - new Date(last.timestamp).getTime()
    if (ageMs > E2E_GATE_MAX_AGE_MS) {
      reasons.push(`последний прогон для ${app} старше 24ч (${last.timestamp})`)
    }
  } catch (err) {
    reasons.push(`ошибка проверки e2e-статуса (${err instanceof Error ? err.message : String(err)})`)
  }
  const result: E2eGateResult = { blocked: reasons.length > 0, reasons }
  if (reasons.length > 0 && compared) {
    result.hint = comparisonHint(app, compared.e2eSha, compared.targetSha, getChangedPaths)
  }
  return result
}

/**
 * Заметки о расхождении актуальных списков с тем, что процесс MCP запомнил при старте: объясняют, почему
 * маршрут или гейт отличаются от того, что показал бы устаревший список, и что рестарт агенту не нужен.
 * Пусто, когда файл и память совпадают.
 */
function listChangeNotes(app: string, fresh: DeployLists): string[] {
  const lists: Array<{ name: string; startup: readonly string[]; current: readonly string[]; effect: string }> = [
    { name: 'BUILD_ON_S1_APPS', startup: BUILD_ON_S1_APPS, current: fresh.buildOnS1Apps, effect: 'маршрут' },
    { name: 'E2E_GATED_APPS', startup: E2E_GATED_APPS, current: fresh.e2eGatedApps, effect: 'гейт' },
  ]
  return lists.flatMap(({ name, startup, current, effect }) =>
    startup.includes(app) === current.includes(app)
      ? []
      : [
        `ℹ️ ${name} перечитан из файла: ${app} ${
          current.includes(app) ? 'теперь в списке' : 'больше не в списке'
        } (при старте процесса было иначе) — ${effect} по актуальному списку.`,
      ]
  )
}

export interface DeployMcpOptions {
  /**
   * Файл со списками `BUILD_ON_S1_APPS`/`E2E_GATED_APPS`, который `deploy_app` перечитывает при
   * каждом production-деплое. По умолчанию — `libs/infra-config/src/index.ts`; в тестах
   * указывает на временный файл.
   */
  infraConfigPath?: string
}

export function createDeployMcpServer(options: DeployMcpOptions = {}): McpServer {
  const server = new McpServer({ name: '@letar/deploy-mcp', version: '0.1.0' }, { capabilities: { tools: {} } })

  // ─── list_servers ────────────────────────────────────────────────────────────
  server.registerTool('list_servers', {
    description:
      'Список серверов деплоя и маппинг «приложение → сервер». Используй, чтобы не угадывать, где живёт приложение.',
    inputSchema: z.object({}),
  }, async () => {
    return text(
      [
        '## Серверы',
        pretty(SERVERS),
        '',
        '## Приложение → сервер (production)',
        pretty(SERVER_APPS),
        '',
        '_staging любого приложения резолвится на s1 (target: "staging")._',
      ].join('\n'),
    )
  })

  // ─── agent_health ──────────────────────────────────────────────────────────────
  server.registerTool('agent_health', {
    description:
      'Health-check dashboard-agent на сервере (GET /health, без авторизации). Отличает «сервер недоступен» от «токен неверный».',
    inputSchema: z.strictObject({
      server: serverEnum.optional().describe('Сервер: s2 (прод, по умолчанию) или s1 (staging)'),
    }),
  }, async ({ server = 's2' }) => {
    try {
      const res = await agentRequest(server as InfraServer, { path: '/health', auth: false, timeoutMs: 10000 })
      return text(`✅ Агент на **${server}** отвечает.\n\n${pretty(res)}`)
    } catch (err) {
      return errorText(`❌ Агент на **${server}** недоступен: ${err instanceof Error ? err.message : String(err)}`)
    }
  })

  // ─── git_status ────────────────────────────────────────────────────────────────
  server.registerTool('git_status', {
    description:
      'Git-статус репозитория на сервере (GET /api/git/status): ветка, незапушенные/входящие коммиты. Проверяй перед деплоем.',
    inputSchema: z.strictObject({
      server: serverEnum.optional().describe('Сервер: s2 (прод, по умолчанию) или s1 (staging)'),
    }),
  }, async ({ server = 's2' }) => {
    try {
      const res = await agentRequest(server as InfraServer, { path: '/api/git/status' })
      if (!res.success) {
        return errorText(`❌ git_status на ${server}: ${res.error ?? 'неизвестная ошибка'}`)
      }
      return text(`## Git-статус ${server}\n\n${pretty(res.data)}`)
    } catch (err) {
      return errorText(`❌ git_status на ${server}: ${err instanceof Error ? err.message : String(err)}`)
    }
  })

  // ─── deploy_status ───────────────────────────────────────────────────────────
  server.registerTool('deploy_status', {
    description: [
      'Статус деплоя на сервере (GET /api/deploy/status).',
      'Без deployId — текущий/последний деплой. sinceLine — курсор: вернёт только новые строки лога',
      '(экономит контекст при поллинге). В ответе totalLines/fromLine для следующего sinceLine.',
      '',
      'Лог деплоя с s1-сборкой — ~2000 строк / ~250 тыс. символов, целиком он не влезает в ответ.',
      'Ответ ограничен ~30 тыс. символов; если лог обрезан, об этом сказано в начале ответа вместе',
      'с подсказкой sinceLine для продолжения. Вместо чтения всего лога ищи нужное:',
      '- grep — только строки с совпадением, с номерами. По умолчанию подстрока без учёта регистра',
      '  (спецсимволы вроде `[slug]` — как есть); regex: true — регулярное выражение; context: N — по N',
      '  строк вокруг совпадения. Ищет от sinceLine (по умолчанию по всему доступному логу).',
      '- routeTable: true — таблица маршрутов Next.js («Route (app)» … легенда «(Static)/(SSG)/(Dynamic)»):',
      '  сводка по значкам ○/●/ƒ, число путей у параметрических маршрутов (/[locale]/…/[slug]) и сам блок.',
      'grep и routeTable можно вместе; при них массив output в ответе заменяется найденным.',
      '⚠️ dashboard-agent хранит не больше 2000 последних строк — более ранние вытеснены и не ищутся grep.',
      'Таблицу маршрутов агент ≥ 0.18.1 хранит отдельно — routeTable находит её и после вытеснения.',
    ].join('\n'),
    inputSchema: z.strictObject({
      server: serverEnum.optional().describe('Сервер: s2 (прод, по умолчанию) или s1 (staging)'),
      deployId: z.string().optional().describe('ID конкретного деплоя из истории (без него — текущий/последний)'),
      sinceLine: z.number().int().min(0).optional().describe('Вернуть строки лога начиная с этого номера (курсор)'),
      grep: z
        .string()
        .min(1)
        .max(200)
        .optional()
        .describe(
          'Вернуть только строки лога с этой подстрокой (без учёта регистра); с regex: true — регулярное выражение',
        ),
      regex: z.boolean().optional().describe('Трактовать grep как регулярное выражение (по умолчанию — подстрока)'),
      context: z
        .number()
        .int()
        .min(0)
        .max(CONTEXT_MAX)
        .optional()
        .describe(`Строк контекста до и после каждого совпадения grep (0–${CONTEXT_MAX}, по умолчанию 0)`),
      routeTable: z
        .boolean()
        .optional()
        .describe('Вернуть таблицу маршрутов Next.js из лога сборки со сводкой по значкам и числу путей'),
    }),
  }, async ({ server = 's2', deployId, sinceLine, grep, regex, context, routeTable }) => {
    // Параметры-модификаторы без grep — не «молча игнорируем»: это тот же класс ошибки, что
    // run_e2e({ extraArgs }) 2026-09-19, когда вызывающий думал, что фильтр применён.
    if (grep === undefined && (regex !== undefined || context !== undefined)) {
      return errorText('❌ deploy_status: regex и context имеют смысл только вместе с grep.')
    }
    if (grep !== undefined && regex) {
      try {
        new RegExp(grep, 'i')
      } catch (err) {
        return errorText(
          `❌ deploy_status: grep — некорректное регулярное выражение: ${
            err instanceof Error ? err.message : String(err)
          }`,
        )
      }
    }
    const params = new URLSearchParams()
    if (deployId) {
      params.set('deployId', deployId)
    }
    if (sinceLine !== undefined) {
      params.set('sinceLine', String(sinceLine))
    }
    const qs = params.toString()
    try {
      const res = await agentRequest(server as InfraServer, {
        path: `/api/deploy/status${qs ? `?${qs}` : ''}`,
      })
      if (!res.success) {
        return errorText(`ℹ️ ${server}: ${res.error ?? 'нет данных о деплое'}`)
      }
      return text(
        `## Деплой на ${server}\n\n${
          renderDeployStatusBody(res.data, { grep, regex, context, routeTable, sinceLine })
        }`,
      )
    } catch (err) {
      return errorText(`❌ deploy_status на ${server}: ${err instanceof Error ? err.message : String(err)}`)
    }
  })

  // ─── deploy_wait ─────────────────────────────────────────────────────────────
  server.registerTool('deploy_wait', {
    description: [
      'Long-poll ожидание прогресса деплоя (GET /api/deploy/wait) — вместо будильника с ручным',
      'опросом deploy_status по таймеру. Зеркалит deploy_status (тот же снапшот), но держит запрос',
      'открытым и отпускает РАНЬШЕ waitSeconds при: терминальном статусе, смене фазы или смене',
      'признака залипания (PLAN-INFRA.md §38). Возвращает только хвост лога (не sinceLine-курсор) —',
      'фазы (`phases[]`) и `stalled` информативнее прозы в happy-path.',
      'waitSeconds капается на сервере (максимум ~120с — ограничение Fastify/nginx-таймаутов',
      'на туннеле) — при большом деплое зови повторно, пока `running: true`.',
    ].join('\n'),
    inputSchema: z.strictObject({
      server: serverEnum.optional().describe('Сервер: s2 (прод, по умолчанию) или s1 (staging)'),
      deployId: z.string().optional().describe('ID конкретного деплоя из истории (без него — текущий/последний)'),
      waitSeconds: z.number().int().min(1).max(120).optional().describe(
        'Сколько максимум ждать (сервер капает до 120с)',
      ),
    }),
  }, async ({ server = 's2', deployId, waitSeconds }) => {
    const params = new URLSearchParams()
    if (deployId) {
      params.set('deployId', deployId)
    }
    if (waitSeconds !== undefined) {
      params.set('waitSeconds', String(waitSeconds))
    }
    const qs = params.toString()
    try {
      const res = await agentRequest(server as InfraServer, {
        path: `/api/deploy/wait${qs ? `?${qs}` : ''}`,
        // Long-poll держит HTTP-соединение открытым до waitSeconds (капается сервером на 120с) —
        // дефолтный agentRequest-таймаут 30с оборвал бы его раньше, чем сервер сам отпустит ответ.
        timeoutMs: (Math.min(waitSeconds ?? 60, 120) + 15) * 1000,
      })
      if (!res.success) {
        return errorText(`ℹ️ ${server}: ${res.error ?? 'нет данных о деплое'}`)
      }
      return text(`## Деплой на ${server}\n\n${pretty(res.data)}`)
    } catch (err) {
      return errorText(`❌ deploy_wait на ${server}: ${err instanceof Error ? err.message : String(err)}`)
    }
  })

  // ─── deploy_cancel ───────────────────────────────────────────────────────────
  server.registerTool('deploy_cancel', {
    description:
      'Отменяет текущий деплой на сервере (POST /api/deploy/cancel, SIGTERM процессу). ⚠️ Прерывает деплой на полпути.',
    inputSchema: z.strictObject({
      server: serverEnum.optional().describe('Сервер: s2 (прод, по умолчанию) или s1 (staging)'),
    }),
  }, async ({ server = 's2' }) => {
    try {
      const res = await agentRequest(server as InfraServer, { method: 'POST', path: '/api/deploy/cancel' })
      if (!res.success) {
        return errorText(`❌ deploy_cancel на ${server}: ${res.error ?? 'нет активного деплоя'}`)
      }
      return text(`🛑 Деплой на ${server} отменён.\n\n${pretty(res.data)}`)
    } catch (err) {
      return errorText(`❌ deploy_cancel на ${server}: ${err instanceof Error ? err.message : String(err)}`)
    }
  })

  // ─── deploy_app ────────────────────────────────────────────────────────────────
  server.registerTool('deploy_app', {
    description: [
      'Запускает деплой приложения (POST /api/deploy/app) — замена сырого SSH + deploy-affected.sh.',
      'target: "production" (по умолчанию, → сервер приложения) или "staging" (→ s1, образ <app>:staging).',
      'Приложения из BUILD_ON_S1_APPS (libs/infra-config) собираются на s1 даже в production: запрос идёт на',
      's1, образ уходит в registry, релиз выполняется на s2 — deploy_status/deploy_wait смотри на server: "s1".',
      'Списки BUILD_ON_S1_APPS и E2E_GATED_APPS читаются из ревизии origin/main при каждом',
      'production-вызове: правка действует сразу, рестарт MCP не нужен; не смог прочитать — отказ,',
      'а не молчаливый откат на s2 или деплой без гейта.',
      'seed: true → deploy-affected.sh --seed (nx run <app>:db:seed после успешного деплоя).',
      'seedArgs (только вместе с seed: true) — аргументы сида из белого списка: "--sync-texts" (правка текстов',
      'СУЩЕСТВУЮЩИХ записей, если сид это умеет) и "--dry-run" (только вместе с --sync-texts,',
      'ничего не пишет, печатает отчёт). --sync-texts без --dry-run скрипт сам сначала гоняет как dry-run и при',
      'его отказе реальную запись не начинает. Хочешь сперва посмотреть отчёт — первым деплоем',
      'seedArgs: ["--sync-texts","--dry-run"], вторым — ["--sync-texts"].',
      'Возвращает deployId — опрашивай прогресс через deploy_status({ server, deployId, sinceLine }).',
      '⚠️ Изменяет production. Перед деплоем убедись, что коммиты запушены (git_status).',
      '⛔ Для приложений из E2E_GATED_APPS (libs/infra-config; актуальный список — в файле, здесь он не',
      'дублируется, чтобы не устаревать) production-деплой ОТКАЗЫВАЕТ без свежего зелёного e2e на staging',
      'для текущего коммита — не обходится флагом.',
    ].join('\n'),
    inputSchema: z.strictObject({
      app: z
        .string()
        .regex(/^[a-z0-9-]+$/, 'Имя приложения: строчные буквы, цифры, дефис')
        .describe('Имя приложения'),
      target: z
        .enum(['production', 'staging'])
        .optional()
        .describe('production (по умолчанию, сервер приложения) или staging (s1)'),
      seed: z.boolean().optional().describe('Запустить nx run <app>:db:seed после успешного деплоя (--seed)'),
      seedArgs: z
        .array(z.enum(SEED_ARGS_ALLOWED))
        .optional()
        .describe('Аргументы сида (белый список), только вместе с seed: true; --dry-run — только с --sync-texts'),
    }),
  }, async ({ app, target = 'production', seed = false, seedArgs: rawSeedArgs = [] }) => {
    // Дубли схлопываем. Ту же проверку делают агент и deploy-affected.sh: здесь — чтобы отказать до
    // e2e-гейта и вызова агента.
    const seedArgs = [...new Set(rawSeedArgs)]
    if (seedArgs.length > 0 && !seed) {
      return errorText('❌ seedArgs требует seed: true')
    }
    if (seedArgs.includes('--dry-run') && !seedArgs.includes('--sync-texts')) {
      return errorText('❌ seedArgs: --dry-run имеет смысл только вместе с --sync-texts')
    }
    const staging = target === 'staging'
    // Маршрут, e2e-гейт и сборка должны относиться к одной ревизии, даже если локальный чекаут отстаёт.
    let lists: DeployLists | undefined
    let targetSha: string | undefined
    if (!staging) {
      try {
        targetSha = originMainSha()
        lists = options.infraConfigPath
          ? readDeployLists(options.infraConfigPath)
          : parseDeployLists(infraConfigAtRevision(targetSha))
      } catch (err) {
        return errorText(
          [
            `⛔ deploy_app(${app}, production) отказал: не удалось определить актуальные BUILD_ON_S1_APPS / E2E_GATED_APPS.`,
            err instanceof Error ? err.message : String(err),
            '',
            'От списков зависит, куда пойдёт сборка (s1 или s2) и есть ли блокирующий e2e-гейт, поэтому без них',
            'деплой не запускается. Проверь доступность origin/main и `libs/infra-config/src/index.ts`',
            'в этой ревизии и повтори вызов.',
          ].join('\n'),
        )
      }
    }
    const server = resolveDeployServer(app, target as DeployTarget, lists?.buildOnS1Apps)
    const listChangedNote = lists ? listChangeNotes(app, lists) : []
    // e2e-gate: только для production и только для приложений из E2E_GATED_APPS — у остальных
    // нет staging-e2e инфры, проверка была бы чистым шумом (§126 PLAN-INFRA-4.md). Всегда
    // fail-closed — с 2026-09-22 warn-only режима для gated-приложений больше нет.
    const gated = lists?.e2eGatedApps.includes(app) ?? false
    const gate = gated && targetSha
      ? await evaluateE2eGate(
        app,
        undefined,
        () => targetSha,
        (name, sinceSha) => isAffectedSince(name, sinceSha, targetSha),
        (sinceSha) => changedPathsSince(sinceSha, targetSha),
      )
      : { blocked: false, reasons: [] }
    if (gate.blocked) {
      return errorText(
        [
          ...(listChangedNote.length > 0 ? [...listChangedNote, ''] : []),
          `⛔ deploy_app(${app}, production) заблокирован e2e-gate:`,
          ...gate.reasons.map((r) => `- ${r}`),
          '',
          ...(gate.hint ? [...gate.hint, ''] : []),
          'Чтобы снять блок: deploy_app({ app, target: "staging" }) → run_e2e({ app, baseUrl: '
          + `"https://${app}-stage.s1.letar.best" }) → дождаться passed:true на текущем коммите → повторить deploy_app.`,
        ].join('\n'),
      )
    }
    const gatePrefix = listChangedNote.length > 0 ? [...listChangedNote, ''] : []
    try {
      const res = await agentRequest(server, {
        method: 'POST',
        path: targetSha ? '/api/deploy/app/pinned' : '/api/deploy/app',
        body: {
          appName: app,
          staging,
          seed,
          ...(targetSha ? { targetSha } : {}),
          ...(seedArgs.length > 0 ? { seedArgs } : {}),
        },
      })
      if (!res.success) {
        return errorText(
          [...gatePrefix, `❌ Не удалось запустить деплой ${app} (${target}) на ${server}: ${res.error}`].join('\n'),
        )
      }
      const data = res.data as { deployId?: string; seedArgs?: string[] } | undefined
      // Агент старой версии неизвестное поле `seedArgs` молча игнорирует и запустил бы обычный сид без
      // аргументов (для `--dry-run` — с реальной записью). Эхо в ответе — признак, что агент аргументы понял.
      if (seedArgs.length > 0 && !sameStrings(data?.seedArgs, seedArgs)) {
        let cancelNote = 'Деплой отменён.'
        try {
          const cancel = await agentRequest(server, { method: 'POST', path: '/api/deploy/cancel' })
          if (!cancel.success) {
            cancelNote = `⚠️ Отмена не удалась (${
              cancel.error ?? 'нет подробностей'
            }) — проверь deploy_status и отмени вручную.`
          }
        } catch (err) {
          cancelNote = `⚠️ Отмена не удалась (${
            err instanceof Error ? err.message : String(err)
          }) — проверь deploy_status и отмени вручную.`
        }
        return errorText(
          [
            ...gatePrefix,
            `⛔ Агент на ${server} не подтвердил seedArgs (ответ: ${
              JSON.stringify(data?.seedArgs ?? null)
            }) — вероятно, его версия старше поддержки seedArgs; сид без аргументов запускать нельзя.`,
            cancelNote,
            'Обнови dashboard-agent на этом сервере и повтори вызов.',
          ].join('\n'),
        )
      }
      return text(
        [
          ...gatePrefix,
          `🚀 Деплой **${app}** (${target}) запущен на **${server}**.`,
          ...(!staging && server === 's1'
            ? ['Сборка идёт на s1, релиз на s2 (BUILD_ON_S1_APPS): весь ход деплоя — в логе на s1.']
            : []),
          '',
          `Опрашивай прогресс: \`deploy_status({ server: "${server}", deployId: "${
            data?.deployId ?? ''
          }", sinceLine: 0 })\``,
          '',
          pretty(res.data),
        ].join('\n'),
      )
    } catch (err) {
      return errorText(
        [
          ...gatePrefix,
          `❌ deploy_app ${app} (${target}) на ${server}: ${err instanceof Error ? err.message : String(err)}`,
        ].join('\n'),
      )
    }
  })

  // ─── deploy_infra ──────────────────────────────────────────────────────────────
  server.registerTool('deploy_infra', {
    description: [
      'Деплой инфраструктурного сервиса infra/<service> (POST /api/deploy/infra) — запускает',
      'scripts/deploy-infra.sh на сервере: расшифровывает секреты по',
      'infra/<service>/secrets/deploy.conf (если он есть у сервиса) и поднимает docker compose up -d.',
      'PLAN-INFRA.md §18.8.1.',
      'В отличие от deploy_app: нет staging/production выбора и нет e2e-гейта — infra-сервис живёт',
      'на одном конкретном сервере (например traefik — s1, acme-dns — s2), server обязателен.',
      '⚠️ Изменяет инфраструктуру сервера напрямую. Перед деплоем убедись, что коммиты запушены',
      '(git_status) — как и для deploy_app, скрипт поднимает то, что уже в рабочем дереве сервера.',
    ].join('\n'),
    inputSchema: z.strictObject({
      service: z
        .string()
        .regex(/^[a-z0-9-]+$/, 'Имя сервиса: строчные буквы, цифры, дефис')
        .describe('Имя infra/<service>, например "traefik" или "acme-dns"'),
      server: serverEnum.describe('Сервер, на котором живёт сервис (traefik — s1, acme-dns — s2)'),
    }),
  }, async ({ service, server }) => {
    try {
      const res = await agentRequest(server as InfraServer, {
        method: 'POST',
        path: '/api/deploy/infra',
        body: { service },
      })
      if (!res.success) {
        return errorText(`❌ Не удалось запустить деплой инфра-сервиса ${service} на ${server}: ${res.error}`)
      }
      const data = res.data as { deployId?: string } | undefined
      return text(
        [
          `🚀 Деплой инфра-сервиса **${service}** запущен на **${server}**.`,
          '',
          `Опрашивай прогресс: \`deploy_status({ server: "${server}", deployId: "${
            data?.deployId ?? ''
          }", sinceLine: 0 })\``,
          '',
          pretty(res.data),
        ].join('\n'),
      )
    } catch (err) {
      return errorText(
        `❌ deploy_infra ${service} на ${server}: ${err instanceof Error ? err.message : String(err)}`,
      )
    }
  })

  // ─── run_e2e ─────────────────────────────────────────────────────────────────
  server.registerTool('run_e2e', {
    description: [
      'Запускает Playwright e2e-прогон на s1 (POST /api/e2e/run) против staging-контейнера приложения.',
      'Приложение должно быть уже задеплоено на staging (deploy_app target:"staging"). baseUrl — куда бить',
      '⚠️ ВСЕГДА реальный публичный HTTPS-домен `https://<app>-stage.s1.letar.best`, НИКОГДА',
      '`http://localhost:<port>` — localhost не годится для проверки cookie/CORS/OIDC-редиректов, а',
      'если baseUrl случайно окажется недостижим/не тем, Playwright молча поднимет свой локальный',
      'dev-сервер (webServer.reuseExistingServer в playwright.config.ts) и результат прогона будет',
      'ложным — проверял не staging-контейнер, а cold dev-режим (PLAN.md §18.7, aboi 2026-07-19).',
      'Результат пишется в .last-e2e-status/<app>.json и читается e2e-гейтом в deploy_app(production).',
      '⚠️ Для гейта годится только ПОЛНЫЙ прогон (без grep и project; workers можно). Фильтрованный',
      'прогон может статус только ухудшить: зелёный в файл не пишется (остаётся прошлый полный),',
      'красный пишется как passed:false — упавший тест блокирует прод-деплой до нового полного прогона.',
      'Возвращает runId — следи через e2e_wait (long-poll) или e2e_status (мгновенно).',
      '',
      'grep — точечный прогон вместо всего набора (playwright test --grep): имя файла-спека, название',
      'теста/describe-блока (подстрока) или regex. Экономит время, когда нужно подтвердить фикс в паре',
      'тестов, а не гонять все ~100+ (типовой кейс: точечная проверка после фикса конкретной страницы).',
      '',
      'Других аргументов нет: произвольные флаги Playwright (`extraArgs` и т.п.) не принимаются — схема',
      'строгая и отвергает неизвестные ключи. Раньше они молча отбрасывались, и «точечный» прогон',
      'шёл по всему набору (2026-09-19). Допустимы только project, grep, workers.',
    ].join('\n'),
    inputSchema: z.strictObject({
      app: z
        .string()
        .regex(/^[a-z0-9-]+$/, 'Имя приложения: строчные буквы, цифры, дефис')
        .describe('Имя приложения'),
      baseUrl: z
        .string()
        .url()
        .refine((v) => !/^https?:\/\/localhost(:|\/|$)/.test(v) && !/^https?:\/\/127\.0\.0\.1(:|\/|$)/.test(v), {
          message: 'baseUrl не должен быть localhost/127.0.0.1 — используй реальный публичный домен '
            + 'https://<app>-stage.s1.letar.best (иначе Playwright поднимет свой dev-сервер и прогон будет ложным)',
        })
        .describe('Публичный HTTPS-домен staging на s1, например https://aboi-stage.s1.letar.best (НЕ localhost)'),
      project: z
        .string()
        .optional()
        .describe(
          'Playwright project (chromium/firefox/webkit/shard-*); по умолчанию все. '
            + 'С project зелёный итог не засчитывается прод-гейту (неполный набор).',
        ),
      grep: z
        .string()
        .max(200, 'grep слишком длинный (макс. 200 символов)')
        .refine((v) => !/['"`$;|&<>\\\r\n]/.test(v), {
          message: 'grep не должен содержать кавычки/`$;|&<>\\` и переносы строк (интерполируется в shell на s1)',
        })
        .optional()
        .describe(
          'Точечный прогон вместо всего набора: имя файла-спека (например "03-admin-products.admin.spec.ts") '
            + 'или подстрока/regex названия теста, передаётся в `playwright test --grep`. Без него — весь набор. '
            + 'С grep зелёный итог не засчитывается прод-гейту.',
        ),
      workers: z
        .number()
        .int()
        .min(1)
        .max(16)
        .optional()
        .describe(
          'Передаётся в `playwright test --workers`. Без него — дефолт Playwright (все ядра). '
            + 'Полный параллелизм создаёт ресурсную перегрузку на общем staging-контейнере — CPU-bound '
            + 'шаги (scrypt-хеширование, geolocation-таймауты) флейкуют при полном параллелизме и стабильно '
            + 'проходят при workers=1 (aboi, 2026-08-08). Используй при подозрении на ресурсный флейк.',
        ),
    }),
  }, async ({ app, baseUrl, project, grep, workers }) => {
    try {
      const res = await agentRequest('s1', {
        method: 'POST',
        path: '/api/e2e/run',
        body: { app, baseUrl, project, grep, workers },
      })
      if (!res.success) {
        return errorText(`❌ Не удалось запустить e2e для ${app}: ${res.error}`)
      }
      const data = res.data as { runId?: string } | undefined
      const applied = [
        project ? `project=${project}` : '',
        grep ? `grep=${grep}` : '',
        workers !== undefined ? `workers=${workers}` : '',
      ].filter(Boolean)
      return text(
        [
          `🧪 E2E для **${app}** запущен на **s1**.`,
          `Фильтры: ${applied.length > 0 ? applied.join(', ') : 'не заданы — идёт весь набор'}.`,
          ...(project || grep
            ? [
              '⚠️ Прогон с project/grep — неполный: зелёный итог прод-гейт не засчитает, красный — заблокирует деплой.',
            ]
            : []),
          '',
          `Следи за прогрессом: \`e2e_wait({ app: "${app}", runId: "${
            data?.runId ?? ''
          }", sinceLine: 0 })\` (long-poll; e2e_status — мгновенный снапшот)`,
          '',
          pretty(res.data),
        ].join('\n'),
      )
    } catch (err) {
      return errorText(`❌ run_e2e ${app}: ${err instanceof Error ? err.message : String(err)}`)
    }
  })

  // ─── e2e_status ──────────────────────────────────────────────────────────────
  server.registerTool('e2e_status', {
    description: [
      'Статус e2e-прогона на s1 (GET /api/e2e/status). Без runId — последний прогон приложения.',
      'sinceLine — курсор лога. Всегда возвращает lastStatus (персистентный .last-e2e-status/<app>.json),',
      'даже если сейчас ничего не запущено — это то, что читает e2e-гейт в deploy_app(production).',
    ].join('\n'),
    inputSchema: z.strictObject({
      app: z.string().optional().describe('Имя приложения (для lastStatus и последнего прогона)'),
      runId: z.string().optional().describe('ID конкретного прогона из истории'),
      sinceLine: z.number().int().min(0).optional().describe('Курсор лога'),
    }),
  }, async ({ app, runId, sinceLine }) => {
    const params = new URLSearchParams()
    if (app) {
      params.set('app', app)
    }
    if (runId) {
      params.set('runId', runId)
    }
    if (sinceLine !== undefined) {
      params.set('sinceLine', String(sinceLine))
    }
    const qs = params.toString()
    try {
      const res = await agentRequest('s1', { path: `/api/e2e/status${qs ? `?${qs}` : ''}` })
      if (!res.success) {
        return errorText(`ℹ️ e2e на s1: ${res.error ?? 'нет данных'}`)
      }
      return text(`## E2E статус${app ? ` (${app})` : ''}\n\n${pretty(res.data)}`)
    } catch (err) {
      return errorText(`❌ e2e_status: ${err instanceof Error ? err.message : String(err)}`)
    }
  })

  // ─── e2e_wait ────────────────────────────────────────────────────────────────
  server.registerTool('e2e_wait', {
    description: [
      'Long-poll ожидание прогресса e2e-прогона на s1 (GET /api/e2e/wait) — вместо серии быстрых',
      'опросов e2e_status. Зеркалит e2e_status (тот же снапшот: run + lastStatus), но держит запрос',
      'открытым и отпускает РАНЬШЕ waitSeconds, как только в логе появились строки после sinceLine',
      'или прогон завершился (`run.running: false`). Для следующего вызова передай в sinceLine',
      '`run.totalLines` из ответа. waitSeconds по умолчанию 60, сервер капает до 120с (Fastify/nginx-',
      'таймауты на туннеле) — зови повторно, пока `run.running: true`.',
    ].join('\n'),
    inputSchema: z.strictObject({
      app: z.string().optional().describe('Имя приложения (для lastStatus и последнего прогона)'),
      runId: z.string().optional().describe('ID конкретного прогона из истории'),
      sinceLine: z.number().int().min(0).optional().describe('Курсор лога: ждать строк после этой'),
      waitSeconds: z.number().int().min(1).max(120).optional().describe(
        'Сколько максимум ждать (по умолчанию 60, сервер капает до 120с)',
      ),
    }),
  }, async ({ app, runId, sinceLine, waitSeconds }) => {
    const params = new URLSearchParams()
    if (app) {
      params.set('app', app)
    }
    if (runId) {
      params.set('runId', runId)
    }
    if (sinceLine !== undefined) {
      params.set('sinceLine', String(sinceLine))
    }
    if (waitSeconds !== undefined) {
      params.set('waitSeconds', String(waitSeconds))
    }
    const qs = params.toString()
    try {
      const res = await agentRequest('s1', {
        path: `/api/e2e/wait${qs ? `?${qs}` : ''}`,
        // Как у deploy_wait: дефолтный таймаут agentRequest (30с) оборвал бы long-poll раньше ответа сервера.
        timeoutMs: (Math.min(waitSeconds ?? 60, 120) + 15) * 1000,
      })
      if (!res.success) {
        return errorText(`ℹ️ e2e на s1: ${res.error ?? 'нет данных'}`)
      }
      return text(`## E2E статус${app ? ` (${app})` : ''}\n\n${pretty(res.data)}`)
    } catch (err) {
      return errorText(`❌ e2e_wait: ${err instanceof Error ? err.message : String(err)}`)
    }
  })

  return server
}
