/**
 * Конфигурация серверов + реестр приложений dashboard-agent
 * Единый источник: сервер каждого приложения, и (для тех, кого dashboard-agent
 * вызывает по HTTP) порт/host — ОДИН объект `APP_REGISTRY` вместо трёх параллельных
 * Record'ов (`SERVER_APPS` + `APP_PORTS` + `APP_HOSTS`, история — PLAN.md Backlog
 * «Регистрация нового приложения разбросана по 3 местам»). `APP_PORTS`/`APP_HOSTS`
 * ниже — производные экспорты для обратной совместимости (`app-registry.ts`,
 * guard-тесты), сам объект правится в одном месте.
 *
 * s1 — 185.56.162.213 (с 2026-09-19): e2e-раннер + staging + registry (управляется через
 *      deploy-mcp, не входит в SERVER_APPS). Роль «staging» до 2026-09-19 называлась `s3` по
 *      имени старого сервера — переименована в `s1` (PLAN-INFRA-6.md §188); прежний s1 выведен
 *      из эксплуатации 2026-06-20.
 * s2 — s2.letar.best (все production-приложения)
 * Настоящий s3 (185.130.251.234: хранилище/media/IPFS/GlitchTip) dashboard-agent не запускает,
 * в `CronServer` его нет.
 *
 * `port`/`host` — ЛОКАЛЬНАЯ копия подмножества канона `APP_PORTS`/`APP_HOSTS` из
 * `@letar/infra-config` (только те приложения, кого dashboard-agent реально вызывает
 * по HTTP). Копия, а не импорт — см. заголовок `server-config.guard.spec.ts` рядом
 * (Dockerfile.production изолирован от монорепо). Дрейф значений от канона ловят
 * `server-config.guard.spec.ts` (сервер) и `app-registry.guard.spec.ts` (порт/host).
 */

import { hostname } from 'os'

/** Сервер на котором выполняется задача */
export type CronServer = 's1' | 's2'

interface AppRegistryEntry {
  server: CronServer
  /** Задан только для приложений, которых dashboard-agent вызывает по HTTP (cron/алерты). */
  port?: number
  /** Docker container name внутри `kami-network`. `dashboard-agent` — self-reference на localhost. */
  host?: string
}

/** Единый реестр приложений: сервер + (опционально) HTTP-адрес. */
const APP_REGISTRY: Record<string, AppRegistryEntry> = {
  'dashboard-agent': { server: 's2', port: 3100, host: 'localhost' },
  dashboard: { server: 's2', port: 3002, host: process.env.DASHBOARD_HOST ?? 'dashboard-app' },
  'driving-school': { server: 's2', port: 3003, host: process.env.DRIVING_SCHOOL_HOST ?? 'driving-school-app' },
  mandala: { server: 's2', port: 3004, host: process.env.MANDALA_HOST ?? 'mandala-app' },
  kami: { server: 's2', port: 3005, host: process.env.KAMI_HOST ?? 'kami-app' },
  dsperevod: { server: 's2', port: 3019, host: process.env.DSPEREVOD_HOST ?? 'dsperevod-app' },
  studio: { server: 's2', port: 3024, host: process.env.STUDIO_HOST ?? 'studio-app' },
  archetest: { server: 's2' },
  mugcup: { server: 's2' },
  mera: { server: 's2' },
  notebook: { server: 's2' },
  // Rollout-профиль (§18.6): нет фиксированного порта/имени контейнера, внутренний порт
  // приложения всегда 3010 (см. docker-compose.production.yml traefik.loadbalancer.server.port),
  // network alias — статический (сохраняет NPM/Traefik forward host независимо от scale).
  'auth-hub': { server: 's2', port: 3010, host: 'auth-hub-app' },
  time: { server: 's2', port: 3013, host: process.env.TIME_HOST ?? 'time-app' },
  'form-example': { server: 's2' },
  'form-docs': { server: 's2' },
  grandslamcup: { server: 's2' },
  pravda: { server: 's2' },
  'animatrona-landing': { server: 's2' },
  // Тот же rollout-профиль, что у auth-hub выше — фиксированный внутренний порт 3010.
  'animatrona-tracker': { server: 's2', port: 3010, host: 'animatrona-tracker-app' },
  umami: { server: 's2' },
  aboi: { server: 's2', port: 3018, host: process.env.ABOI_HOST ?? 'aboi-app' },
  'aira-web': { server: 's2' },
  svoichuzhie: { server: 's2', port: 3021, host: process.env.SVOICHUZHIE_HOST ?? 'svoichuzhie-app' },
  aprel8008: { server: 's2' },
  'kami-key-the-landing': { server: 's2' },
  'letar-landing': { server: 's2' },
  'starter-docs': { server: 's2', port: 3130, host: 'starter-docs-app' },
  domwellbes: { server: 's2', port: 3025, host: process.env.DOMWELLBES_HOST ?? 'domwellbes-app' },
}

/** Полный маппинг приложений на серверы (производное от `APP_REGISTRY`). */
export const SERVER_APPS: Record<string, CronServer> = Object.fromEntries(
  Object.entries(APP_REGISTRY).map(([app, entry]) => [app, entry.server]),
)

/** Получить сервер для приложения */
export function getServerForApp(app: string): CronServer {
  return APP_REGISTRY[app]?.server ?? 's2'
}

/** Карта портов приложений, известных dashboard-agent (производное от `APP_REGISTRY`). */
export const APP_PORTS: Record<string, number> = Object.fromEntries(
  Object.entries(APP_REGISTRY)
    .filter((entry): entry is [string, AppRegistryEntry & { port: number }] => entry[1].port !== undefined)
    .map(([app, entry]) => [app, entry.port]),
)

/** Карта хостов приложений, известных dashboard-agent (производное от `APP_REGISTRY`). */
export const APP_HOSTS: Record<string, string> = Object.fromEntries(
  Object.entries(APP_REGISTRY)
    .filter((entry): entry is [string, AppRegistryEntry & { host: string }] => entry[1].host !== undefined)
    .map(([app, entry]) => [app, entry.host]),
)

/**
 * Определяет текущий сервер: env SERVER_NAME → hostname → fallback s2
 */
export function getCurrentServer(): CronServer {
  // Приоритет: переменная окружения > hostname
  if (process.env.SERVER_NAME?.includes('s1')) {
    return 's1'
  }
  if (process.env.SERVER_NAME?.includes('s2')) {
    return 's2'
  }

  const host = hostname()
  if (host.includes('s1')) {
    return 's1'
  }
  if (host.includes('s2')) {
    return 's2'
  }

  console.warn(`[ServerConfig] Не удалось определить сервер из hostname "${host}", используем s2 по умолчанию`)
  return 's2'
}
